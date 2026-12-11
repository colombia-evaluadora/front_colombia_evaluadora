# CLAUDE.md

Guía para Claude Code (claude.ai/code) y cualquier agente que trabaje en este repo. Prioriza lo **no obvio**: contratos con el backend, trampas y qué patrón copiar cuando conviven varios.

---

## 1. Comandos

Gestor: **pnpm** (11.25.0 en CI; `package.json` no declara `packageManager`). Node 24.

```bash
pnpm dev                    # Vite en :5173 (proxy /api → VITE_APP_API_PROXY_TARGET, default http://localhost:8080)
pnpm build                  # tsc -b && vite build (variables/params sin usar ROMPEN el build)
pnpm typecheck              # tsc -b --noEmit (lo que corre CI)
pnpm lint                   # oxlint
pnpm test                   # Vitest, proyecto `unit` (node) · pnpm test:related <ficheros> · pnpm test:changed
pnpm doctor:changed         # React Doctor sobre lo que difiere de origin/dev
pnpm fe help                # CLI del repo: lectura acotada, scaffold, worktrees, PR (skill `usando-fe-cli`)
```

- Tests: junto al fichero, en `node`; DOM con `// @vitest-environment jsdom`. Detalle y escalera de verificación: `.claude/rules/tests.md` y skill `verificando-front-rapido`.
- Storybook (`pnpm storybook`), `pnpm test-storybook` y `pnpm test:e2e` no se usan para verificar cambios (ver §10).
- `pnpm format:check` falla en ~todo el repo (nunca pasó por oxfmt): **no es gate**; no asumas que el código existente está formateado.
- Antes de dar algo por terminado: `pnpm fe check --tsc` (o `pnpm test:changed`, `pnpm typecheck` y `pnpm lint`).

---

## 2. Stack

- React 19 + TypeScript 6 + Vite 8, **React Compiler activo** (`@rolldown/plugin-babel` + `reactCompilerPreset`): no agregues `useMemo`/`useCallback` por reflejo.
- **TanStack Router** (code-based, no file-based) · **TanStack Query** (todo estado de servidor) · **TanStack Form** · **TanStack Table**.
- UI: shadcn estilo **`base-sera` sobre Base UI (`@base-ui/react`), NO Radix** · Tailwind v4 CSS-first · sonner (toasts) · zod v4 · date-fns · axios · MSW.
- Alias `@/*` → `src/*`. Se usa el alias incluso dentro del mismo feature.

### TypeScript (`tsconfig.app.json`)
- **Sin `"strict": true`** → `strictNullChecks` apagado. No confíes en que el compilador te avise de `null`/`undefined`.
- Activos: `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly` (**prohibido `enum`, `namespace`, parameter properties** — usá uniones de literales / objetos `as const`), `verbatimModuleSyntax` (**usá `import type`** para tipos), `noFallthroughCasesInSwitch`.

### Estilo de código
- oxfmt: **sin punto y coma**, comillas dobles.
- oxlint: `react/rules-of-hooks` es error; `react/only-export-components` warning (con `allowConstantExport`).
- **Todo texto de UI, mensajes de error y comentarios en español.** Identificadores mayormente en inglés, pero los términos de dominio sin traducción limpia quedan en español (`sede`, `jornada`, `matricula`, `planilla`, `enunciado`…). Rutas y claves de permisos en español.
- Componentes como **named exports** (el router los carga por nombre).
- **Nombres de archivos y carpetas de `src/` en kebab-case**: todo en minúsculas y guiones, sin guiones bajos ni mayúsculas (`form-user-details.tsx`, `ui/stories/`, `caras/02-muy-feliz/02-muy-feliz-verde.png`). Aplica también a mocks, assets y helpers.

---

## 3. Estructura

```
src/
  main.tsx          # arranca MSW (si corresponde) y luego renderiza
  provider.tsx      # QueryClient → Theme → Tooltip → RouterContextProvider (+ <Toaster/>)
  router.tsx        # TODAS las rutas (≈960 líneas)
  index.css         # tokens de tema Tailwind v4
  components/       # UI transversal: layout/, notice/, search/, ui/ (shadcn), data-table, pagination, date-picker…
  config/           # env.ts, paths.ts, breadcrumbs.ts
  features/<f>/     # un dominio de negocio por carpeta (ver §6)
  hooks/            # use-data-table, use-table-pagination, use-field-variant, use-mobile, use-truncated
  lib/              # infraestructura: clientes HTTP, auth, query client, helpers de backend (ver §5)
  mocks/            # MSW: browser.ts, handlers/, db/
  types/            # api.ts (User, Role, AuthResponse), declaraciones de módulos
worker/index.js     # Cloudflare Worker: estáticos + proxy /api/*
```

Convención de un feature (`api/{query,mutations,types}`, `components/`, `hooks/`, `pages/`, `lib/`, `docs/`), mapa de componentes reutilizables y tamaño: `.claude/rules/arquitectura-reutilizables.md`. Los features reales se desvían: **al editar, sigue la convención del subfeature donde estás**.

---

## 4. Arranque, router y navegación

### Boot
1. `main.tsx` → `enableMocking()`: si `env.ENABLE_API_MOCKING`, importa dinámicamente `mocks/browser` y hace `worker.start()` **antes** de renderizar. `onUnhandledRequest` solo reporta requests `/api/*` no manejadas.
2. `provider.tsx`: `QueryClientProvider` → `ThemeProvider` → `TooltipProvider` → `RouterContextProvider` (renderiza `HeadContent`/`Matches`/`Scripts`, no `RouterProvider`). El contexto del router (`{ queryClient }`) se fija al crearlo en `router.tsx`.

### Rutas (`src/router.tsx` + `src/config/paths.ts`)
- Cada página: `createRoute({ getParentRoute, path: paths.app.x.path, component: lazyRouteComponent(() => import("@/features/..."), "NombreExportado"), validateSearch, staticData: { breadcrumb } })`.
- **Agregar una ruta requiere 3 cosas**: (1) la entrada en `paths.ts` (`path` relativo al padre + `getHref()` absoluto), (2) el `createRoute`, (3) **agregarla al `routeTree`** al final del archivo. Si olvidás (3), la ruta no existe.
- Hijos de `/app` usan paths **relativos** (`"cobertura/matricula"`); `getHref()` devuelve `/app/...`. Params con sintaxis `$param`.
- **No pongas un param dinámico de un segmento junto a hermanos estáticos**: usá `detalle/$id` o `editar/$id` (antes `matricula/$id` se tragaba `matricula/configuracion`).
- Los route objects se **exportan** y los features los importan desde `@/router` para hooks tipados: `coberturaMatriculaRoute.useSearch()`, `.useNavigate()`, `.useParams()`.
- Opciones: `defaultPreload: "intent"`, `scrollRestoration`, `defaultNotFoundComponent`, `defaultErrorComponent`.

### Árbol
- `/` → siempre redirige a `/login` (no hay landing).
- `_auth` (pathless, `AuthLayout`): `/login` (si ya hay sesión redirige a `redirectTo || /app`), `/forgot-password`, `/forgot-username`, `/check-email?token`, `/restore-password?token`, `/activate?token`.
- `/app` (`ProtectedLayout`): `beforeLoad` → `hasSession(queryClient)`; sin sesión → `redirect({ to: "/login", search: { redirectTo } })`.
  - `/app/` (index): carga el menú del usuario y redirige al **primer ítem del sidebar** (`getLandingNavUrl`), que es **Inicio** (`/app/inicio`) cuando el rol lo tiene en su menú; sin red y sin menú, fallback `/app/planeador/actividades`; sin ningún ítem, `/app/sin-acceso`. (`/app/cobertura/reserva-de-cupo` solo redirige a `/app/cobertura/inscritos`, para no romper enlaces viejos.)
  - `cobertura/*` → `features/coverage`
  - `_audits` (pathless + `NoticeProvider`) → `registro-de-actividad/*` → `features/administration/audits`
  - `administracion/roles-menus` → `features/administration/roles-menus`
  - `establecimiento-educativo/periodos*` → `features/establishment/academic-period`
  - `_establishment` (pathless + `NoticeProvider`) → `establecimiento-educativo/{general,sedes,funcionarios,agregar,editar/$id}` → `establishment/{institution,campuses,employees}`
  - `gestion-academica/{informes,referentes-curriculares}*` → `features/academic-management`
  - `planeador/*` → `features/planeador`
  - `asistencia*` → `features/academic-management/asistencia`
- Una ruta va en `routeTree` solo bajo el padre de su `getParentRoute` (las de `_establishment` cuelgan únicamente de `establishmentLayoutRoute`).

### Search params
- Schemas zod en `features/<f>/api/schema.ts`, pasados a `validateSearch`.
- Patrón: toda clave `.optional().catch(undefined)`; `page`/`pageSize` con `z.coerce.number().catch(0).default(0)`; más `sortBy`/`sortDir`. **Una URL inválida nunca debe tirar.** (Excepción a evitar: `asistenciaManualSearchSchema` exige `fecha`/`sede` sin `.catch`.)
- `page`, `pageSize`, `sortBy`, `sortDir` son los nombres que espera `useTablePagination`.
- Actualizar filtros: `navigate({ search: (prev) => ({ ...prev, ..., page: 0 }), replace: true })`.

### Breadcrumbs (`config/breadcrumbs.ts`)
- `staticData.breadcrumb: Crumb[] | (params) => Crumb[]` con `Crumb = { label, to? }`.
- Gana el match **más profundo** (no se concatenan niveles): cada ruta hoja declara la **miga completa**. Usá las constantes de grupo (`COBERTURA_CRUMB`, `ESTABLECIMIENTO_CRUMB`…) al inicio.
- Todas las migas deben tener `to` (si falta alguna, no se emite el JSON-LD). No muestres ids opacos como miga; `humanizeSlug` para slugs.

### Sidebar / menú (`features/navigation`)
- El menú **lo decide el backend por rol**: `GET /eval-col/my-menus` (unión de menús de todos los roles del usuario). No uses `/menus` (catálogo completo) ni `/sso-admin/myMenu` (legacy) para el sidebar.
- `menu-mapper.ts` arma un árbol de 2 niveles (padre por `idParent`, orden `menuOrder`, descarta `visible:false` y nodos sin URL).
- Íconos del backend (`"Book-Open-Icon"`, `"user"`, `"fas fa-..."`) → `getNavIcon()` en `navigation/api/ui-mappings.ts`.
- Rutas hermanas que deben marcar activo el mismo ítem: `NAV_PATH_ALIASES` en `nav-main.tsx`.
- Menú y permisos se cachean con `staleTime: Infinity`; mutaciones de menús invalidan `["navigation","menu"]`.

---

## 5. Infraestructura (`src/lib`)

Todo va a un solo gateway (`env.API_URL` = `/api`); el servicio lo da el prefijo:

| Prefijo | Servicio | Cómo llamarlo |
|---|---|---|
| `/eval-col/...` | motor de queries SSO de la app (la mayoría) | `evalCol.*` o `api.*` con path completo |
| `/auth/...`, `/sso-admin/...`, `/register/...` | auth-center / SSO | `api.*` sin prefijo |
| `/audit-cval/...` | auditoría (ClickHouse read-only) | `apiPath(mock, real, AUDIT_API_PREFIX)` |
| `/files/...` | file-service (multipart, view tokens) | `postMultipart` / `patchMultipart` (`lib/files.ts`) |
| `/reportes/<key>` | exportación PDF/Excel | `downloadReport` (`lib/report-client.ts`) |
| `/ai/...` | ai-control-service (observaciones de informes) | `api.post` |

Detalle (api-client, evalCol, apiPath, envelope, auth, helpers, variables de entorno) en `.claude/rules/infraestructura-lib.md`; firma y usos de uno concreto: `pnpm fe use evalCol` / `fe find <nombre>`.

---

## 6. Features (dominio y particularidades)

### `coverage` — Cobertura
Un sub-feature por subdominio: `matricula/`, `reservations/`, `pre-matricula/`, `enrollments/` (inscritos); `shared/` tiene el schema de búsqueda y los ui-mappings comunes:
- **Matrícula** (el más completo y **real**): lista, agregar (~70 campos), detalle, editar, configuración de campos por establecimiento (visible/obligatorio/editable), retirar/reingresar, cambios masivos de sede/grado/grupo (`move-matricula.ts`), homologación. Endpoints `/eval-col/matricula/query`, `/eval-col/cobertura-academica/matricula[/{id}]` (GET detalle, POST/PATCH **multipart**, **PUT = eliminar**, `{id}/retirar|reingresar` PUT). `create-matricula.ts` orquesta: resolver sede/jornada **por nombre** → periodo (`/periodos/resolver-matricula`) → grado → buscar/crear estudiante y acudiente → multipart → documentos extra. Formularios con `useState` + validación manual guiada por la config de campos (decisión documentada en `schema.ts`).
- **Reserva de cupo**, **Pre-matrícula** (prototipo: año 2025→2026 hardcodeado, `onConfirm` con TODO), **Inscritos** (detalle stub): endpoints `/coverage/...` **solo existen en MSW** → no funcionan con mocks apagados.
- Trío a copiar para pantallas de lista: `matricula/components/table/table-matricula.tsx` + `matricula/api/query/use-matricula-query.ts` + `matricula/hooks/use-matricula-filters.ts`.
- Los mocks de matrícula para retirar/eliminar quedaron desactualizados respecto de los paths reales.

### `establishment` — Establecimiento educativo
- `institution/` (EE: DANE, NIT, datos complementarios, escudo, rector), `campuses/` (sedes), `employees/` (funcionarios + permisos rol×sede×jornada), `academic-period/` (periodos y todo lo que cuelga: periodos de evaluación, criterios, escalas de valoración, grados, grupos, plan de estudio, áreas/asignaturas, especialidades, horario, asignaciones académicas — como tabs lazy en `evaluation-periods-section.tsx`, cada tab con su `NoticeProvider`).
- `institution`/`campuses`/`employees`: **legacy** — ramas mock/real con `apiPath`, forms con `useState` + `safeParse` manual, mutaciones partidas en `create.ts` (fn) + `use-create.ts` (hook), payloads camelCase anidados: en modo real el fn de la mutación pasa los valores por un adaptador local (`toRealBackendPayload` en `institution/api/mutations/create.ts` y `employees/api/mutations/update.ts`, `toRealCreatePayload`/`toRealUpdatePayload` en `campuses/api/mutations/create.ts`) que aplana catálogos a `.id` y saca `id`/campos read-only; con mocks se manda el objeto de dominio tal cual (`toOutgoingPayload`).
- `academic-period`: **más nuevo** — solo backend real (`/eval-col/...` hardcodeado, sin mocks), forms con `useForm` de TanStack + zod `validators`, un archivo por operación (`create-grade.ts` exporta `useCreateGrade`), bodies **UPPER_SNAKE planos** (`FK_SEDE`, `PAGE_INDEX`, `SORTING_ID`, `RESERVA: "S"|"N"`).
- Dos sistemas de catálogos: `employees/api/query/use-catalogs.ts` (`useCatalogQuery(CATALOGS.X)`) y `academic-period/api/query/fetch-select-category.ts` (`fetchSelectCategory("JORNADA")` → `GET /eval-col/select/:CATEGORIA`). Otros features importan ambos. Para resolver texto → `pk_lista_valor` al armar un body usá `resolveCatalogId(queryClient?, CATEGORIA, nombre, { match | normalize })` / `findCatalogId(rows, ...)` (`academic-period/api/query/resolve-catalog-id.ts`); los `resolveXxxId` existentes son one-liners sobre él.
- Resultados de escritura `{ rows: [{ fn_x: id }] }` → `extractWriteResultId`; bulk delete → `summarizeBulkDelete`/`formatBulkDeleteError` (en `academic-period/api/utils/`). En `academic-period`, los campos reutilizables van en `components/fields/` y los helpers puros en `utils/`.
- Archivos gigantes (editá con cuidado, en porciones): `employees/components/dialogs/dialog-manage.tsx` (67 KB), `dialog-create-rating-scale.tsx`, `dialog-create-study-plan.tsx`, `add-establishment-page.tsx`.

### `academic-management` — Gestión académica
- `curricular-references/`: referentes curriculares (enfoque FORMATIVO/EVALUATIVO que determina reglas del planeador), con enunciados y evidencias (evidencia = enunciado con `ENUNCIADO_PADRE`). `export.ts` solo funciona con MSW.
- `reports/` (página en `reports/pages/reports-page.tsx`): Informes — cascada sede→año→jornada→periodos (incluye "Final", `PERIODO_FINAL_ID = -1`)→grupos; consolidar, observaciones cualitativas de preescolar generadas por IA (`/ai/observaciones/*`, 409 si no se manda `SOBRESCRIBIR`), boletín PDF. Todo el estado en la URL. Todo vía `evalCol.postRows` (lecturas por POST).
- `asistencia/`: calendario mensual, registro manual por sesión (preescolar usa `ACTIVIDAD` en lugar de `ASIGNATURA`/`BLOQUE`), seguimiento. Sus mutaciones **no** aceptan `mutationConfig`. Acoplamiento circular con planeador (`invalidarPlaneadorPorAsistencia`).

### `planeador` — Planeador docente
- Dominio: **Actividades** (ventana de fechas, tipo, evaluativa/formativa/recuperación, instrumento de evaluación: Rúbrica / Lista de cotejo / Escala de valoración / Otro, recursos, adaptaciones, estudiantes) agrupadas en **Unidades temáticas** (método de cálculo Ponderado / Promedio simple / Suma de puntos → la actividad lleva `PONDERACION` **o** `NOTA_MAXIMA`, nunca ambos; criterios por nivel; instrumento propio de la unidad desde V488). **Planilla** de calificación por periodo→grado→grupo→asignatura.
- Páginas: actividades (rail por día `?dia` + calendario mensual o `ActividadDetallePanel` si `?actividad`, modos `?modo=grades|approval`), crear/editar actividad, unidades (`?unidad`, tabs por referente `?instrumento`), crear/editar unidad, planilla (estado local), vista previa de recurso (el recurso viaja en search; el form se guarda en sessionStorage con `lib/actividad-form-draft.ts`).
- `components/forms/form-editar-actividad.tsx` (orquestador; las secciones viven en `form-editar-actividad/`) sirve para crear y editar. `defaultValues` se leen una vez al montar: la página espera los datos y usa `key={id}`. Controles de Base UI ignoran `<fieldset disabled>` → cada sección recibe `disabled` explícito.
- **Guardado multi-paso con orden obligatorio**: actividad (POST/PUT) → vínculo unidad → evidencias (una por request) → materiales (PUT, reemplazo total) → instrumento (PUT; necesita que el PUT de actividad ya haya fijado `FK_TLV_INSTRUMENTO_EVALUACION`, si no 400/22023) → adaptaciones (reemplazo total) → criterios → estudiantes. Los PUT de reemplazo total **borran archivos que no se reenvíen por `archivoId`**.
- Contrato: bodies UPPER_SNAKE, flags `"S"|"N"`, **campos JSONB se mandan como string JSON** (`DEFINICION`, `MATERIALES`, `ADAPTACIONES`, `CALIFICACION`), no hay DELETE (bajas por PATCH). Nombres de catálogo → `pk_lista_valor` con `resolveXxxId(nombre)` al armar el body.
- Query keys: **solo desde `planeadorKeys`** (`api/query-keys.ts`), bajo `["planeador", ...]`: `actividades.{all,lista,mias,calendario,stats,programacion}`, `actividad.{detalle,calificaciones,instrumento,…}(id)`, `unidades.{all,lista}`, `unidad.{detalle,criterios,actividades,…}(id)`, `planilla.{calificaciones.{all,lista},columnas}`. Asistencia también la usa (`sedesOpciones`).
- "Instrumento" tiene **dos significados**: `?instrumento=` / `/unidades/tabs` = etiqueta del referente ("Unidad temática" / "Proyecto pedagógico"); `Actividad.instrumento` = instrumento de evaluación. Además, nombre visible ("Rúbrica") ≠ código de planilla (`RUBRICA`).
- Detectar unidad formativa con `useUnidadReferenteQuery(...).esFormativo`, no con `enfoquePedagogico` (viene hardcodeado).
- El mock devuelve objetos camelCase de dominio (no filas snake_case) → ~10 hooks ramifican por `env.ENABLE_API_MOCKING`.
- Invalidación de actividades: create/update/delete/importar usan `invalidarListadosActividades` (`api/query/invalidar-listados-actividades.ts`), que invalida `planeadorKeys.actividades.all` (prefijo real del rail, calendario, stats, listado legado y programación) y, si se le pasa, el detalle. Las calificaciones de cualquier actividad (id en el medio de la key) se filtran con `esCalificacionesDeActividad`.

### `administration`
- `roles-menus/`: asignación de menús a roles (transferencia de dos paneles, "Solo lectura", reordenamiento por drag nativo HTML5), CRUD de menús y planes. El árbol es estrictamente de 2 niveles y el backend rechaza hijos sin su padre → todo guardado pasa por `partitionKnownMenus` + `withRequiredParents` (`api/types/role-menu.ts`, con tests). Todo vía `evalCol`.
- `audits/` ("Registro de actividad"): sesiones, operaciones por sesión, grilla de tablas, operaciones por tabla, ver cambios, **revertir** (`POST /sso-admin/audit/revert`), export. Real vía `apiPath(..., AUDIT_API_PREFIX)` + `api/real-mapping.ts`.
- No hay pantalla de usuarios acá: los funcionarios están en `establishment/employees`.

### `auth`
Login email/contraseña contra el SSO (**no hay login Microsoft ni selección de rol**). Recuperación de contraseña (`forgotPassword` → `check-email` → `restorePassword`; compatible con dos versiones del backend, ambas terminan en `EmailNotRegisteredError`), recuperar usuario por documento, activación de cuenta (reusa el form de restore). `passwordRules` en `api/schema.ts` es la fuente única de reglas y del checklist visual.

### `inicio` — Inicio (módulo H)
Primera vista del menú de todos los roles (Administración del Sistema, Sección 4.5; Guía, Secciones 23 y 24). Contrato con el back en `docs/inicio/contrato-back.md`; plan e inventario en `docs/inicio/PLAN-inicio.md`.
- **Tarjetas genéricas**: el back manda cada tarjeta con su `patron` (0 a 5: cifra, cifra con línea, tendencia, barras, lista, mapa de calor) y sus datos; el front no programa una pantalla por código H. Lo que se ve por rol lo decide el back (Acceso a la vista de origen, Regla 1, indicadores apagados).
- **Piezas**: `InicioPage` (cabecera con filtros en la URL, *Requiere su atención*, *Indicadores y gráficas* en mampostería con `CeldaMamposteria`, columna derecha con Avisos y Configuración del Inicio), `TarjetaInicio`, `PanelPersonalizar` (lógica pura en `lib/personalizar.ts`), `PanelAmpliar`, `DesglosePage` (`/app/inicio/desglose/$codigo`), `ConsultaAcudientesPage`, `ModalConfigurarIndicador`, `ModalComparacion` y `ConfiguracionInicio`.
- **Solo consulta**: guarda únicamente Personalizar (por persona y rol), plazo y umbrales (engranaje), la comparación, Indicadores apagados y el Corte. Las cifras se calculan al abrir y con *Actualizar* (Regla 42): las queries van con `staleTime: Infinity` y sin recarga al enfocar. Sin conexión muestra `OfflineEmptyState`.
- **Mocks por rol**: `src/mocks/db/inicio/tarjetas-<rol>.ts` (cifras del prototipo) exportan un `RolInicioMock`; se registran en `roles.ts`. El selector **«Ver como»** de la página (solo con mocks; lista servida por `GET /inicio/mock/roles`) elige el rol y lo guarda en `localStorage` (`inicio-mock-rol`). `roles.test.ts` comprueba que cada rol cargue, que sus Ver lleven a rutas existentes y que engranajes y Ampliar respondan: un rol nuevo entra ahí solo.
- **Con el back real**, `/app/inicio` necesita el ítem de menú **Inicio** en `/eval-col/my-menus`; sin él, el guard lo bloquea y `/app` aterriza como antes.

### Otros
- `assistant`: chat con el agente de ai-control-service (`/api/ai/agente/**`, SSE). Cada mensaje manda `contextoUi` (ruta, filtros, parámetros y formularios abiertos con valor/error/opciones); el agente responde acciones de UI (`lib/acciones-ui.ts`) que el front revalida y aplica. **Nunca envía un formulario**: rellena y la persona guarda.
  - **Navegación interna**: `lib/catalogo-rutas.ts` (fuente única de subrutas: agregar, editar/$id, detalle/$id, search como `?actividad=`/`?tab=`, con menú TMENU y permiso `ver|crear|editar`). El backend usa una copia JSON: al cambiar el catálogo, regenerala con `node --experimental-strip-types scripts/catalogo-rutas-json.ts > <sso>/ai-control-service/src/main/resources/agente/catalogo-rutas.json`. `lib/navegacion-ui.ts` revalida contra el router (`validateSearch` zod) y `/usuarios/permisos-menu` antes de navegar. Ruta nueva que el agente deba abrir → entrada en el catálogo (el test `catalogo-rutas.test.ts` exige que exista en `paths.ts`).
  - **Formularios**: TanStack Form → `useFormularioTanstackAsistente(form, { codigo, entidad, campos, bloqueado })` (`lib/formulario-tanstack.ts`; usa `form.setFieldValue`, nunca el DOM). Forms con `useState` → `useFormularioAsistente` a mano (ej. `coverage/matricula/hooks/use-asistente-matricula.ts`). El `codigo` debe estar en `CodigoFormularioAgente` **y** en el backend (`FormulariosFront` en código o `ai.ui_formulario`); si no, solo se lee. Sin registro, `lib/lectura-dom.ts` lee el form visible por aria/labels como `pantalla.lectura` (solo lectura). Registrados: funcionario, actividad y unidad del planeador, periodo académico, matrícula.
- `files`: `useArchivoViewUrl` (token de vista de 5 min, refetch 1 min antes) + `ArchivoImage`.

### Acoplamientos entre features (aceptados, pero tenelos presentes)
`establishment/academic-period` es proveedor de casi todos (`fetchSelectCategory`, sedes, grados, asignaturas, jornadas). `CatalogItem` sale de `establishment/employees/api/types/catalog`. `ExportFormat`/`ExportResult` de `establishment/institution/api/types/export.ts`. Planeador ↔ asistencia en ambos sentidos.

---

## 7. Patrones preferidos para código nuevo

Se cargan al tocar esos ficheros: `.claude/rules/patrones-api.md` (query hook, keys, mutaciones, contrato eval-col), `patrones-listas.md` (listas, avisos, estilos) y `patrones-formularios.md`. **Para crear una capa nueva no copies código: `pnpm fe new feature|screen|dialog|mock …`** (verificado: compila con `tsc`).

---

## 8. Mocking (MSW)

→ `.claude/rules/mocks-y-contrato.md`. Handler y datos de ejemplo: `pnpm fe new mock <área/nombre> <Entidad>`.

---

## 9. CI/CD, ramas y deploy

Ramas de trabajo desde `dev` (`feature/*` → `dev` squash → `test` → `main`; `test` y `main` solo reciben merges). CI solo en `dev` (`tsc -b --noEmit`, lint, test, build; React Doctor informativo). Commits `type(scope): descripción [taskId]`; PR con `.github/pull_request_template.md` (`pnpm fe pr`). Deploy, workflows, secretos, promoción y rollback: `.claude/rules/ci-cd.md`.

---

## 10. Storybook

Solo del design system (`src/components/ui/stories`); no se levanta para verificar cambios. Detalle: `.claude/rules/storybook.md`.

---

## 11. Trampas rápidas (lo que ninguna herramienta avisa)

- ¿Endpoint nuevo? Decide cliente (`evalCol` vs `api` vs `files` vs `downloadReport`), si necesita `apiPath` + handler MSW y si toca las listas de `api-client.ts`.
- ¿Invalidación? Con la factory `api/query-keys.ts`, y la key invalidada debe ser **prefijo real** de las de lectura.
- ¿Pantalla con `NoticeProvider`? Los errores de axios ya no salen solos: muéstralos tú.
- ¿Fecha? `date-value` vs `date-time-value` (su `formatDateValue` difiere).
- `strictNullChecks` apagado: comprueba nulls a mano en datos del backend (catálogos con `name` vacío: valida por `id != null`).
- Las comprobables (tablas sin `"use no memo"`, `enum`, `<Select>` sin items, ruta sin `routeTree`) las cubren `pnpm fe audit` y los hooks.

---

## 12. Proyecto hermano

Existe `front_pigse` (mismo stack y patrones), con el que a veces se comparte código puntual (p. ej. auth). No asumas que vive dentro de este repo ni lo modifiques sin pedido explícito. Las colecciones Postman que citan los comentarios del planeador casi todas **no están en este repo** (solo `planeador-ver-editar-actividad.postman_collection.json`).

---

## 13. Reglas de UI (obligatorias en toda vista)

→ `.claude/rules/ui-reglas-13.md` (se carga al tocar vistas y componentes). Antes de entregar una vista, léela y revísala contra esa lista; `pnpm fe audit --changed` cubre las comprobables (max-w, `confirm`, `Select` sin items…). Las más violadas: acciones de fila con `AccionesFila` («Ver detalle» primero), Guardar deshabilitado sin cambios, rojo solo si borra/apaga, Sí/No como `Switch`, mayúscula inicial.

## 14. Configuración de Claude (`.claude/`)

- `rules/` (las de ruta se cargan al tocar esos ficheros; `comportamiento.md` siempre): `comportamiento`, `arquitectura-reutilizables`, `permisos`, `offline`, `rendimiento-react`, `ui-intocable`, `ui-reglas-13`, `react-memo`, `mocks-y-contrato`, `tests`, `patrones-{api,listas,formularios}`, `infraestructura-lib`, `rutas-navegacion`, `ci-cd`, `storybook`, `feature-*`, `dominio-planeador-asistencia`.
- `skills/`: `usando-fe-cli`, `verificando-front-rapido`, `integrando-endpoint-front`, `leyendo-prototipo`. `agents/`: `front-implementer`, `front-reviewer`, `lector-prototipo`. `hooks/`: guardias de Bash/Edit, avisos tras editar y pistas ante fallos.
- CI: `.github/workflows/react-doctor.yml` (informativo, solo errores nuevos por PR a `dev`).
