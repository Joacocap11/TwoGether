import React, { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, Gym, GymBathroomRating, GymRating, imageUrl, UploadFile } from '../../src/api';
import { pickImage } from '../../src/picker';
import {
  Button,
  ConfirmDelete,
  DateText,
  ErrorState,
  Field,
  KeyboardAwareScreen,
  Loading,
  Photo,
  PhotoPicker,
  PersonTone,
  ScoreSelector,
  styles,
  orderByTone,
  personTone,
  personColor,
} from '../../src/ui';

export default function GymDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const numeric = Number(id);
  const router = useRouter();
  const qc = useQueryClient();
  const users = useQuery({ queryKey: ['users'], queryFn: api.users });
  const detail = useQuery({ queryKey: ['gym', numeric], queryFn: () => api.gym(numeric), enabled: !isNew });
  const people = useMemo(() => orderByTone(users.data ?? [], u => u.name).slice(0, 2), [users.data]);

  const [editing, setEditing] = useState(isNew);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<UploadFile | null>(null);
  const [error, setError] = useState('');
  const [modalImage, setModalImage] = useState<string>();

  useEffect(() => {
    const item = detail.data;
    if (!item) return;
    setName(item.name);
    setDate(item.visit_date);
    setLocation(item.location ?? '');
    setNotes(item.notes ?? '');
  }, [detail.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error('Agrega un nombre y una fecha ISO (AAAA-MM-DD).');
      }
      const payload = { name, visit_date: date, location: location || null, notes: notes || null };
      const result = isNew ? await api.createGym(payload) : await api.updateGym(numeric, payload);
      if (photo) await api.uploadGym(result.id, photo);
      return result.id;
    },
    onSuccess: async savedId => {
      setPhoto(null);
      setEditing(false);
      await qc.invalidateQueries({ queryKey: ['gyms'] });
      await qc.invalidateQueries({ queryKey: ['gym', savedId] });
      router.replace(`/smartfit/${savedId}`);
    },
    onError: e => setError(e instanceof Error ? e.message : 'No se pudo guardar la visita.'),
  });

  if (!isNew && detail.isPending) return <Loading />;
  if (!isNew && detail.isError) return <ErrorState message={(detail.error as Error).message} retry={() => detail.refetch()} />;

  const item: Gym | undefined = detail.data;

  async function pickPhoto() {
    const file = await pickImage();
    if (file) setPhoto(file);
  }

  if (!isNew && item && !editing) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item.name}</Text>
            <DateText value={item.visit_date} />
            {item.location ? <Text style={styles.muted}>{item.location}</Text> : null}
          </View>
          <ConfirmDelete
            label="visita a Smart Fit"
            onConfirm={async () => {
              await api.deleteGym(numeric);
              qc.invalidateQueries({ queryKey: ['gyms'] });
              router.back();
            }}
          />
        </View>
        {item.notes ? <Text style={[styles.muted, { marginTop: 10 }]}>{item.notes}</Text> : null}
        {item.image_path ? (
          <Pressable onPress={() => setModalImage(item.image_path!)} style={{ alignSelf: 'center', marginTop: 16 }}>
            <Photo path={item.image_path} size={180} />
          </Pressable>
        ) : null}
        <Text style={[styles.title, { fontSize: 20, marginTop: 20 }]}>
          Promedio gimnasio {item.average_rating != null ? `${item.average_rating.toFixed(1)}/10` : 'Sin puntuaciones todavía'}
        </Text>
        <Text style={styles.muted}>
          Promedio baños {item.bathroom_average_rating != null ? `${item.bathroom_average_rating.toFixed(1)}/10` : 'Sin puntuaciones todavía'}
        </Text>
        {people.map(person => {
          const rating = item.ratings.find(r => r.user_id === person.id);
          const bathroom = item.bathroom_ratings.find(r => r.user_id === person.id);
          const tone = personTone(person.name);
          return (
            <GymRatingEditor
              key={person.id}
              name={person.name}
              tone={tone}
              gymId={numeric}
              personId={person.id}
              existing={rating}
              existingBathroom={bathroom}
              onSaved={() => qc.invalidateQueries({ queryKey: ['gym', numeric] })}
            />
          );
        })}
        <Button title="Editar visita" onPress={() => setEditing(true)} secondary />
        <Modal visible={Boolean(modalImage)} transparent onRequestClose={() => setModalImage(undefined)}>
          <Pressable style={{ flex: 1, backgroundColor: '#000c', justifyContent: 'center', alignItems: 'center' }} onPress={() => setModalImage(undefined)}>
            <Pressable
              onPress={() => setModalImage(undefined)}
              style={{ position: 'absolute', top: 50, right: 24, zIndex: 1, backgroundColor: '#0006', borderRadius: 20, padding: 8 }}
            >
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>✕</Text>
            </Pressable>
            <Image source={{ uri: imageUrl(modalImage) }} style={{ width: '94%', height: '70%', resizeMode: 'contain' }} />
          </Pressable>
        </Modal>
      </ScrollView>
    );
  }

  return (
    <KeyboardAwareScreen style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{isNew ? 'Nueva visita a Smart Fit' : 'Editar visita'}</Text>
      <Field label="Nombre" value={name} onChangeText={setName} placeholder="Smart Fit..." />
      <Field label="Fecha de visita (AAAA-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-01-31" />
      <Field label="Ubicación" value={location} onChangeText={setLocation} />
      <Field label="Notas" value={notes} onChangeText={setNotes} multiline />
      <Text style={styles.label}>Foto</Text>
      <PhotoPicker label="Foto de la visita" uri={photo?.uri} existing={item?.image_path} onPick={pickPhoto} />
      {!isNew ? (
        <Text style={[styles.muted, { marginTop: 10 }]}>
          Las puntuaciones de gimnasio y baños se agregan después de guardar la visita.
        </Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={save.isPending ? 'Guardando…' : 'Guardar visita'} onPress={() => save.mutate()} disabled={save.isPending} />
      {!isNew ? <Button title="Cancelar" onPress={() => setEditing(false)} secondary /> : null}
    </KeyboardAwareScreen>
  );
}

function GymRatingEditor({
  name,
  tone,
  gymId,
  personId,
  existing,
  existingBathroom,
  onSaved,
}: {
  name: string;
  tone: PersonTone;
  gymId: number;
  personId: number;
  existing?: GymRating;
  existingBathroom?: GymBathroomRating;
  onSaved: () => void;
}) {
  const accent = personColor(tone);
  const [score, setScore] = useState(existing?.score ?? 0);
  const [opinion, setOpinion] = useState(existing?.opinion ?? '');
  const [bathroomScore, setBathroomScore] = useState(existingBathroom?.score ?? 0);
  const [error, setError] = useState('');
  const saveGym = useMutation({
    mutationFn: () => api.upsertGymRating(gymId, personId, { score, opinion: opinion || null }),
    onSuccess: onSaved,
    onError: e => setError(e instanceof Error ? e.message : 'No se pudo guardar la puntuación de gimnasio.'),
  });
  const saveBathroom = useMutation({
    mutationFn: () => api.upsertGymBathroomRating(gymId, personId, { score: bathroomScore }),
    onSuccess: onSaved,
    onError: e => setError(e instanceof Error ? e.message : 'No se pudo guardar la puntuación de baños.'),
  });
  return (
    <View style={[styles.card, { borderColor: accent, borderWidth: 1.5, marginTop: 16 }]}>
      <Text style={{ color: accent, fontWeight: '800', fontSize: 18, marginBottom: 10 }}>{name}</Text>
      <Text style={styles.label}>Puntuación gimnasio de {name}</Text>
      <ScoreSelector value={score} tone={tone} onChange={setScore} />
      <Field label={`Opinión de ${name} (opcional)`} value={opinion} onChangeText={setOpinion} multiline />
      <Button
        title={saveGym.isPending ? 'Guardando…' : existing ? 'Actualizar puntuación de gimnasio' : 'Guardar puntuación de gimnasio'}
        onPress={() => saveGym.mutate()}
        disabled={saveGym.isPending || !score}
        secondary
      />
      <Text style={[styles.label, { marginTop: 14 }]}>Puntuación baños de {name}</Text>
      <ScoreSelector value={bathroomScore} tone={tone} onChange={setBathroomScore} />
      <Button
        title={saveBathroom.isPending ? 'Guardando…' : existingBathroom ? 'Actualizar puntuación de baños' : 'Guardar puntuación de baños'}
        onPress={() => saveBathroom.mutate()}
        disabled={saveBathroom.isPending || !bathroomScore}
        secondary
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}
