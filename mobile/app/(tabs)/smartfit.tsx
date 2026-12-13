import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api, Gym, User } from '../../src/api';
import { Button, DateText, ErrorState, Loading, Photo, styles, colors, orderByTone, personTone, personColor } from '../../src/ui';

export default function SmartFit() {
  const query = useQuery({ queryKey: ['gyms'], queryFn: api.gyms });
  const users = useQuery({ queryKey: ['users'], queryFn: api.users });
  const router = useRouter();
  const [search, setSearch] = useState('');
  const items = useMemo(
    () => (query.data ?? []).filter(x => `${x.name} ${x.location ?? ''}`.toLowerCase().includes(search.toLowerCase())),
    [query.data, search],
  );
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorState message="No se pudieron cargar las visitas a Smart Fit." retry={() => query.refetch()} />;
  return (
    <FlatList
      data={items}
      keyExtractor={x => String(x.id)}
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshing={query.isRefetching}
      onRefresh={() => query.refetch()}
      ListHeaderComponent={
        <>
          <Text style={styles.title}>Smart Fit</Text>
          <Text style={styles.subtitle}>Visitas al gimnasio compartidas.</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar visitas..."
            placeholderTextColor="#61717B"
            style={styles.input}
          />
          <Button title="＋ Nueva visita" onPress={() => router.push('/smartfit/new')} />
        </>
      }
      renderItem={({ item }) => <GymCard item={item} users={users.data ?? []} onPress={() => router.push(`/smartfit/${item.id}`)} />}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.muted}>Aún no hay visitas a Smart Fit.</Text>
        </View>
      }
    />
  );
}

function GymCard({ item, users, onPress }: { item: Gym; users: User[]; onPress: () => void }) {
  const people = orderByTone(users, u => u.name).slice(0, 2);
  return (
    <Pressable style={[styles.card, { flexDirection: 'row', gap: 13 }]} onPress={onPress}>
      <Photo path={item.image_path} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '800' }} numberOfLines={2}>{item.name}</Text>
        {item.location ? <Text style={styles.muted} numberOfLines={1}>{item.location}</Text> : null}
        <DateText value={item.visit_date} />
        <Text style={{ color: colors.ink, fontWeight: '700', marginTop: 6 }}>
          Promedio gimnasio {item.average_rating != null ? `${item.average_rating.toFixed(1)}/10` : 'Sin puntuar'}
        </Text>
        <Text style={styles.muted}>
          Promedio baños {item.bathroom_average_rating != null ? `${item.bathroom_average_rating.toFixed(1)}/10` : 'Sin puntuar'}
        </Text>
        <View style={{ marginTop: 6 }}>
          {people.map(person => {
            const accent = personColor(personTone(person.name));
            const gymScore = item.ratings.find(r => r.user_id === person.id)?.score;
            const bathScore = item.bathroom_ratings.find(r => r.user_id === person.id)?.score;
            return (
              <Text key={person.id} style={{ color: accent, fontWeight: '700' }} numberOfLines={1}>
                Gimnasio {person.name}: {gymScore != null ? `${gymScore}/10` : 'Sin puntuar'} · Baños {person.name}: {bathScore != null ? `${bathScore}/10` : 'Sin puntuar'}
              </Text>
            );
          })}
        </View>
      </View>
    </Pressable>
  );
}
