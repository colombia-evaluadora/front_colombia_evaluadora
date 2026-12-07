---
paths:
  - "src/lib/**"
  - "src/features/**/api/**"
  - "src/mocks/**"
  - "src/config/env.ts"
---

# Infraestructura `src/lib`: clientes HTTP, envelope, auth, helpers y variables de entorno (antes CLAUDE.md §5)

Toda llamada va a `env.API_URL` (`/api`, mismo origen). En dev lo proxea Vite; en deploy, el Worker. Los microservicios se distinguen por prefijo de path:

| Prefijo | Servicio | Cómo llamarlo |
|---|---|---|
| `/eval-col/...` | motor de queries SSO de la app (la mayoría) | `evalCol.*` o `api.*` con path completo |
| `/auth/...`, `/sso-admin/...`, `/register/...` | auth-center / SSO | `api.*` sin prefijo |
| `/audit-cval/...` | auditoría (ClickHouse read-only) | `apiPath(mock, real, AUDIT_API_PREFIX)` |
| `/files/...` | file-service (multipart, view tokens) | `postMultipart` / `patchMultipart` (`lib/files.ts`) |
| `/reportes/<key>` | exportación PDF/Excel | `downloadReport` (`lib/report-client.ts`) |
| `/ai/...` | ai-control-service (observaciones de informes) | `api.post` |

## `api-client.ts` — instancia axios `api`

- **El interceptor desenvuelve `response.data`** y hay un `declare module "axios"` global que retipa `get/post/put/patch/delete` a `Promise<T>`. Todo `api.x<T>()` resuelve **directo al body**. (La augmentación es global: afecta también a `report-client`, que por eso pasa genéricos explícitos `post<AxiosResponse<Blob>>`.)
- `api.query<T>(url, body)`: **POST semánticamente de lectura** (filtros/orden en el body).
- **Token solo en memoria** (`setAuthToken`), nunca en `localStorage`. La persistencia la da la cookie httpOnly `sso_refresh` + `POST /auth/refresh`.
- Listas que hay que mantener al agregar endpoints de auth:
  - `UNAUTHENTICATED_ENDPOINTS`: no se les adjunta Bearer.
  - `PUBLIC_ENDPOINTS`: un 401 ahí no es "sesión vencida".
  - `PROBE_ENDPOINTS`: nunca muestran toast (404 esperado).
  - (Ojo: `/sso-admin/activationTokenStatus` y `/activateAccount` no están en ninguna.)
- Sesión vencida (401 fuera de login/públicos): latch `isHandlingExpiredSession` → un solo toast, `queryClient.clear()`, `window.location.href = /login?redirectTo=...`.
- Toast global de error con `cleanErrorMessage(data.message)`, salvo probes o `setSuppressGlobalErrorToast(true)` (lo activa `NoticeProvider`, ver §7).
- `cleanErrorMessage`: traduce violaciones `UNIQUE` de Postgres vía `CONSTRAINT_MESSAGES` (agregá ahí nuevas constraints disparables por el usuario); si no, primera línea sin el prefijo `"Conflict: ERROR: "` (los `RAISE` de PL/pgSQL están pensados para el usuario).
- Helpers: `getErrorMessage(error)` (para banners en diálogos), `isNotFoundError` (404 → not-found del router en páginas de detalle), `isConflictError` (409).

## `eval-col-client.ts` — `evalCol`

- Antepone `/eval-col` y desenvuelve el envelope `{ rows, outParams }` (acepta arrays planos del mock).
- `getRows`, `postRows` (lecturas por POST), `postRow`, `patchRow`, `putRow`, `put`. `toRow` **tira si no hay filas**.
- Es la opción preferida para endpoints nuevos de eval-col.

## `api-routes.ts` — `apiPath(mockPath, realPath, prefix = "/eval-col")`

- Con mocks devuelve `mockPath` (rutas viejas en inglés: `/establishments/campuses`), sin mocks `${prefix}${realPath}` (rutas reales en español).
- **Nunca escribas `/eval-col` dentro de `realPath`.** Endpoints de auth-center sin prefijo → pasá `""`.

## `response-envelope.ts`

- El backend real envuelve cada SELECT en `{ rows: [...] }`; MSW suele devolver la forma ya desenvuelta. Estas funciones son **no-op con mocks activos**.
- `unwrapRows` (lista) · `unwrapRow` (una fila, tira si vacío) · `unwrapPaginated` (`fn_*_listar_paginado` → `{ rows, pageCount, totalCount }`, la forma que esperan las tablas).
- Úsalas con `api.*`; `evalCol` ya desenvuelve (siempre).

## Auth (`auth.ts`, `auth-mapper.ts`, `authorization.tsx`)

- `useLogin` → `POST /auth/login` (header `x-remember-me: true` si "Mantener sesión iniciada"; el backend ajusta el `Max-Age` de la cookie). Respuesta: solo `{ token, ... }`, **sin usuario**.
- El usuario se deriva **decodificando el JWT sin verificar** (`toAuthUserFromToken`): `sub` = email, `name`, `roles[]`. `isSuperAdmin` = rol `CEVAL-SUPER_ADMINISTRADOR`. `role` es `"ADMIN"` solo si el claim literal es `"ADMIN"` → **los usuarios reales casi siempre quedan `USER`**; para chequeos finos usá `user.roles` o `useMenuPermission`.
- `getUser()` = `POST /auth/refresh` (no hay `/auth/me`); `useUser()` (key `["auth-user"]`); `hasSession(queryClient)` para guards.
- `useLogout` → `POST /auth/logout` + `queryClient.clear()` (necesario: menú/permisos tienen `staleTime: Infinity`).
- **Permisos por pantalla (preferido)**: `useMenuPermission("CODIGO")` (`features/navigation/api/use-menu-permission.ts`) → `{ puedeCrear, puedeEditar, puedeEliminar, puedeVer, isLoading }`; **todo denegado mientras carga**. Códigos: `ESTABLECIMIENTO`, `SEDES_EDUCATIVAS`, `FUNCIONARIOS`, `PERIODOS_ACADEMICOS`, `MATRICULA`, …
- `<Authorization allowedRoles>` / `useAuthorization()` (tira si no hay usuario): legacy, un solo uso.
- **No hay gating por rol en el router**, solo por sesión.

## TanStack Query (`query-client.ts`, `react-query.ts`)

- Defaults: `retry: false`, `refetchOnWindowFocus: false`, `staleTime: 60s`.
- `MutationConfig<typeof fn>` para tipar opciones de hooks de mutación.

## Otros helpers

- `report-client.ts` — `downloadReport(key: ReportKey, { format: "pdf"|"excel", filters, sorting, columns, filtersLabel })`: instancia axios aparte (blob, sin unwrap, sin toast global). Lee `Content-Disposition` y `X-Report-Rows`, dispara la descarga y **devuelve `{ status, message }` sin tirar** (422 = demasiadas filas). `columns` = columnas visibles en orden; `filters` = los mismos que usa la tabla (por eso los normalizadores de filtros se exportan). Para un reporte nuevo, agregá la clave a la unión `ReportKey`.
- `files.ts` — `postMultipart`/`patchMultipart(path, data, files)`: aplana el payload a claves con punto y omite null/undefined; **no setees `Content-Type`**. Destino `query` lleva prefijo (`/files/eval-col/...`), destino `endpoint` no (`/files/register/...`). `fetchArchivoViewUrl(id)` → URL corta ya rooteada en `/api/...` (no concatenar con baseURL). En componentes usá `useArchivoViewUrl(fk_tarchivo)` / `<ArchivoImage>` (`features/files`), pasando el **id**, nunca una URL.
- `pagination.ts` — `toPaginated(rows, { pageSize, map, totalKey? })` arma `{ rows, pageCount, totalCount }` desde listados con `total_count` repetido por fila (tolera lista vacía, total string/ausente, `pageSize` 0); `toPageCount(total, pageSize)` para componentes. No dupliques `Math.ceil(total / pageSize)`. (Distinto de `unwrapPaginated`, que lee el `page_count` del backend.)
- `query-request-mapping.ts` — `toSingleSort(sorting)`: el backend real bindea `:BODY.SORTING.ID/.DESC` como objeto y `null` rompe el validador de placeholders. Solo para el backend real (el mock espera el array).
- `catalogs.ts` (slugs `CATALOGS.X`) · `catalog-options.ts`: `toSelectOptions` (value = **id**, para forms) vs `toSearchOptions` (value = **código**, para filtros/URL). **Todo `<Select items>` de `ui/select.tsx` necesita `toSelectItemsMap(options)`** o el trigger no muestra la etiqueta.
- Fechas — **dos módulos con funciones homónimas y semántica distinta**: `date-value.ts` (`yyyy-MM-dd`, `formatDateValue` → `""` al limpiar) vs `date-time-value.ts` (`yyyy-MM-dd'T'HH:mm`, y su `formatDateValue` → **`null`** al limpiar, para modelos `string | null`). Importá del correcto.
- `success-messages.ts` — `SUCCESS_MESSAGES[entidad].{created,updated,deleted,deletedMany(n),deactivated}`. Los toasts de éxito salen de acá, **no** del `message` del backend. Los de error sí usan el mensaje del backend.
- `text-input.ts` — sanitizadores de `onChange`: `toDigitsOnly(v, max)` (VARCHAR numéricos; **nunca `type="number"`**), `toNitInput`, `toDigitsOrRangeInput`, `toLettersOnly`, `toSafeTextInput`, `toPersonNameInput`, `toPhoneInput`, `toAlphanumericDocInput`, `toAddressInput` (cada uno con su `*_PATTERN` para validar). **Para inputs nuevos usá `<Input kind="nombre|documento|documento-alfanumerico|telefono|correo|direccion|texto">`** (o `kind` en `TextField`/`MatriculaTextField`): filtra al escribir y pone el teclado; `INPUT_KINDS` define cada tipo.
- `image-file.ts` — límites (2 MB, jpeg/png/svg, 4000 px), `imageFileSchema`, `optionalImageFile` (`nullish` = mantener la imagen existente), validadores sync/async.
- `forms/` — `useAppForm`, `withForm`, `useFieldContext`, `useFormContext` y los **campos registrados** (`fields.tsx`: `TextField`, `TextareaField`, `NumberField`, `SelectField`, `DateField`, `CheckboxField`), `isFieldInvalid`, `FormDisabledProvider`/`useFormDisabled` y `messages.ts` (mensajes de validación compartidos). Ver §7 "Formularios".
- `utils.ts` — `cn()`.

## Variables de entorno (`src/config/env.ts`)

Solo se leen las `VITE_APP_*` (se les quita el prefijo) y se validan con zod; todas tienen default. **Todo lo `VITE_APP_*` queda en el bundle público: nunca secretos.**

| Variable | Default | Uso |
|---|---|---|
| `VITE_APP_API_URL` | `/api` | baseURL de axios |
| `VITE_APP_ENABLE_API_MOCKING` | **`true` si falta** | solo `active` \| `inactive` (otro valor tira al importar). `.env.example` trae `inactive` |
| `VITE_APP_APP_URL` | `http://localhost:5173` | URLs absolutas (JSON-LD de migas) |
| `VITE_APP_NAME` | `COLOMBIA-EVALUADORA` | id de app en el SSO (`?app=`) |
| `VITE_APP_API_PROXY_TARGET` | `http://localhost:8080` | **solo** `vite.config.ts` (proxy dev); no está en `env.ts` |

Cambiar el modo mock cambia paths (`apiPath`), unwrapping (`response-envelope`) y ramas `if (env.ENABLE_API_MOCKING)` de varios hooks.
