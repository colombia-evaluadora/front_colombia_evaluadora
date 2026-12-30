---
paths:
  - "src/mocks/**"
  - "src/lib/**"
  - "src/features/**/api/**"
---

# Contrato con el backend real y mocks

- **El SSO manda todos los parámetros como string.** Booleanos (`bool_sn` `'S'/'N'`), fechas,
  números vacíos, `jsonb` y arrays llegan como texto; el cast vive en el backend (cada
  placeholder del SQL va con `CAST(:BODY.x AS …)`). El front no «arregla» tipos: manda lo que
  el contrato dice y deja constancia si el back no valida.
- **Reparto del shaping.** Front: snake→camel (un `mapKeys` genérico), `pageCount =
  ceil(totalCount / pageSize)` con el `total_count` que cada fila ya trae, filtros por **id**
  (`statusId`, no «ACTIVO») y mandar la **PK** que ya conoce, no el código de negocio.
  Backend: reshape multi-valor (`breaks[]` → dos arrays), orquestación multi-tabla, joins y
  anidar `jsonb`, dominios `bool_sn`. Si lo del back falta, se pide; no se simula en el front.
- **Catálogos** (`TLISTA_VALOR`): `GET /eval-col/select/:CATEGORIA`; las funciones esperan
  `PK_LISTA_VALOR`, no el texto. Valores de selects y combos salen de ese endpoint, nunca fijos.
  **Grado y Grupo no son catálogo:** son `TGRADO`/`TGRUPO` por período
  (`POST /eval-col/grados/query/:FK_PERIODO`, `POST /eval-col/grados/:FK_GRADO/grupos/query`);
  la Jornada ya viene en cada grupo. Estado de matrícula es un slug snake_case del `NOMBRE`.
- **Qué manda el motor:** sin DELETE (baja lógica `ACTIVE=false`), sin LIMIT/OFFSET propios, el
  WRITE con SQL directo no devuelve el id (releer por llave natural); el que llama a una función sí,
  como `{ rows: [{ fn_x: id }] }` (`extractWriteResultId`). Las rutas reales
  están en `public.query.path_template`.
- **Acciones por vista:** `TMENU.ADMITE_GUARDAR/ELIMINAR` es el tope para todos los roles; el
  permiso efectivo es lo marcado en el rol limitado por lo que admite la vista. Una acción que
  la vista no admite se muestra «—», sin interruptor. El «Usuario de soporte» del documento es
  el Superadministrador (no es un rol aparte). Ids de rol: 1-3 globales, 7-9 por establecimiento.
- **Lo que el front use y el back no tenga** (ruta, campo, validación) → entrada en el `pendientes-back.md` del módulo (detalle de MSW, abajo).
- **Fechas:** la columna `fecha` de `/actividades/:ID/calificaciones` es el eco de `?fecha=`,
  no una fecha con asistencia: usar `fecha_asistencia` / `fechaAsistencia`. La fecha la
  resuelve el backend.

## Detalle de MSW (antes CLAUDE.md §8)

- `VITE_APP_ENABLE_API_MOCKING` es de **build**. `dev` (Worker de vitrina) se buildea con `active`; `test`/`production` con `inactive`.
- `src/mocks/handlers/index.ts` concatena los arrays `xxxHandlers` de cada dominio. **MSW usa el primer match**: registrá rutas estáticas antes que las `:id`.
- DB **en memoria** (arrays/Maps exportados y mutados directo), sin persistencia: recargar resetea todo. faker con **seed fija** por archivo (datos reproducibles). Ids con `db/next-id.ts` (`max + 1`).
- Archivos `*-helpers.ts` en `handlers/` (p. ej. `session-operations-helpers.ts`) son helpers, no handlers: no exportan un array de handlers ni se registran en `index.ts`.
- Auth mock (`db/auth.ts`, `handlers/auth.ts`): JWT `alg: none`, cookie `sso_refresh` simulada, `/auth/refresh` identifica por cookie. Usuarios fixture: `admin@example.com`, `user@example.com`, `docente@example.com` (contraseña `password`). Tokens fijos `mock-reset-token`, `mock-activation-token`.
- Agregar un handler: datos en `mocks/db/<dominio>/x.ts` tipados con los tipos del feature → `mocks/handlers/<dominio>/x.ts` con `http.*` + `await delay(...)` → registrarlo en `index.ts`. **El path y la forma de respuesta los dicta el hook en modo mock** (`apiPath` puede devolver la ruta vieja en inglés; `response-envelope` es no-op con mocks): leé el hook antes de escribir el handler.
- Partes sin mock (solo backend real): `establishment/academic-period`, `adaptaciones-reutilizables` del planeador. Partes solo-mock: reservas, pre-matrícula, inscritos, export de referentes.
