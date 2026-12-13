# Expo Updates / EAS Update — TwoGether

## Estado real del APK publicado en AppDownloads (v1.3.0)

Verificado contra el build real (`eas build:list`), no asumido:

| | |
|---|---|
| Versión nativa | 1.3.0 |
| versionCode | 4 |
| Perfil de build usado | **`preview`** (no `production`) |
| Canal embebido | **`preview`** |
| Branch EAS que recibe sus OTA | **`preview`** |
| Runtime | `1.3.0` (`runtimeVersion.policy: "appVersion"`) |
| `updates.url` | `https://u.expo.dev/9cc1c463-e33b-4b13-a62f-b1495ca8b0d0` |
| `EXPO_PUBLIC_API_BASE_URL` | `http://twogether.home.arpa:3001/api/v1` |

**Importante:** el APK que está instalado/instalándose desde AppDownloads
escucha el canal `preview`, **no** `production`. El canal `production`
sigue en runtime `1.2.0` (última OTA publicada ahí: "fix(ui): correct
money input and hotel amenity state", hace 2 meses) y es irrelevante para
este APK. A la fecha, **no se publicó ninguna OTA en el branch `preview`
para runtime `1.3.0`** (`eas update:list --branch preview` no devuelve
grupos).

## Publicar una actualización compatible con el APK ya distribuido

El bundle del APK 1.3.0 ya contiene exactamente el código del commit
`9f2a265`/`53514c4` (el commit `53514c4` sólo toca `.gitignore`, sin
diferencia de app). Por eso **no se publicó ninguna OTA ahora**: sería un
bundle idéntico al ya embebido, sin motivo.

Para el próximo cambio JS/TS que sí deba llegar a este APK:

```bash
cd mobile
# commitear el cambio SIN tocar "version" en app.json (debe seguir en 1.3.0)
npx eas-cli update --branch preview --message "texto breve del cambio"
```

Si en el futuro se decide usar el canal `production` para builds
distribuidos reales (recomendado, ver más abajo), habría que:

1. Generar un nuevo APK con `--profile production` (eso sí exige un APK
   nuevo, porque el canal queda fijado en tiempo de build).
2. A partir de ahí, publicar con `npx eas-cli update --branch production ...`.

## Verificar una actualización publicada

```bash
npx eas-cli update:list --branch preview --limit 5
npx eas-cli channel:view preview
```

Confirmar que `Runtime Version` del grupo publicado es `1.3.0` (si no,
nunca llegará al APK instalado).

## Cuándo usar OTA vs. generar un APK nuevo

Igual criterio que MyFinance (ver `MyFinance/docs/ota-updates.md`):
OTA para JS/TS puro sin tocar `version`; APK nuevo para dependencias
nativas, SDK de Expo, permisos o configuración nativa nuevos.

## ¿Conviene mantener `runtimeVersion.policy: "appVersion"`?

**Se mantiene, sin generar un APK nuevo para este cambio.** Justificación:

- El problema real no fue la policy en sí, sino **el hábito de subir
  `version` en cada feature**, lo que fuerza un runtime nuevo y por lo
  tanto bloquea OTA en cada release aunque el cambio sea JS puro. La
  policy `appVersion` es razonable si versionar significa "cambio
  mayor/con build nuevo" y las correcciones chicas **no** tocan
  `version`.
- Cambiar a `policy: "sdkVersion"` reduciría los runtimes a uno por SDK de
  Expo (más estable), pero igualmente exigiría un nuevo APK para
  adoptarlo (el runtime embebido no se puede cambiar por OTA), así que no
  se justifica hacerlo ahora sólo para esto.
- Acción recomendada sin costo de build: a partir de ya, **no incrementar
  `version` salvo que el cambio sea realmente nativo**; así los próximos
  fixes/features JS quedan en runtime `1.3.0` y se distribuyen 100% por
  OTA al branch `preview` (o `production`, una vez generado un build con
  ese canal).

## Rollback de una OTA

```bash
npx eas-cli update:list --branch preview --limit 5   # ubicar el group-id bueno anterior
npx eas-cli update:republish --branch preview --group <group-id-anterior>
```

## Limitaciones y costos

- Mismas limitaciones que MyFinance: OTA no cruza runtimes, plan gratuito
  de EAS con límites de build/MAU, sin red la app usa el último bundle
  descargado con éxito.
- Esta auditoría es de **configuración**, no una prueba física de OTA en
  un dispositivo Android real.
