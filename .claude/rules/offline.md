---
paths:
  - "src/lib/offline/**"
  - "src/features/offline/**"
  - "src/features/**/api/mutations/**"
  - "src/features/**/api/query/**"
  - "src/features/**/api/query-keys.ts"
---

# Sin conexión (offline): lo que un cambio normal puede romper

Diseño: `docs/offline/PLAN-offline.md` (lista blanca, persister de lecturas, outbox propia,
idempotencia en el gateway, nunca inventar estado del servidor). Detalle en `src/lib/offline/README.md`.

- **Query key nueva = revisar `lib/offline/modulos-persistibles.ts`:** solo se guardan sin red las
  queries cuya *raíz* de key está en `RAICES` (lista blanca). Una raíz nueva que no esté ahí no
  se consulta sin conexión. Datos de sesión, 2FA, tokens de archivo o búsquedas efímeras nunca entran.
- **Escritura nueva:** o es en línea (y `guardarNecesitaConexion` / `onlineOnlyWrites` la avisan) o
  se hace `encolable({ kind, entityKey, describe, invalidates, send, applyOptimistic? })`
  (`lib/offline/outbox/encolable.ts`) y su módulo se importa en `features/offline/register-handlers.ts`
  (si no, una op guardada no se envía hasta abrir su pantalla). Formularios con cola:
  `FORMULARIOS_CON_COLA` en `online-only-paths.ts`.
- `send` pasa la config de axios a **cada** request (idempotencia por paso); `entityKey` igual =
  FIFO; una alta nueva da su propia clave. Con `queued: true` no hay respuesta del servidor: no
  usar ids ni campos de la respuesta, ni inventar el estado (`tmp-id` solo donde ya se usa).
- `applyOptimistic` se reaplica tras recargar sobre datos del servidor: debe ser idempotente.
- Conectividad: `useConnectivity()` / `useOnlineOnly()`; no `navigator.onLine`. Los errores de red
  no muestran toast ni cierran sesión (`api-client`).
- Fechas y tamaños persistidos: ver `persisted-dates`, `limits.ts`; una query pesada declara su
  `meta.offline`.
- Los tests de `lib/offline` usan relojes y stores falsos: no los ralentices con esperas reales.
