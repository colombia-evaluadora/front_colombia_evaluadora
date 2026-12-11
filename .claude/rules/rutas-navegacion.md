---
paths:
  - "src/router.tsx"
  - "src/config/**"
  - "src/features/navigation/**"
  - "src/main.tsx"
  - "src/provider.tsx"
  - "src/features/**/api/schema.ts"
  - "src/features/**/hooks/use-*filters*.ts"
---

# Arranque, router y navegación (antes CLAUDE.md §4)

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
  - `evaluacion-desempeno/*` (ciclos, evaluaciones, recursos-solicitudes, consolidado, configuracion, mi-evaluacion) → `features/evaluacion-desempeno`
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
