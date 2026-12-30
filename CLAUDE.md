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
  router.tsx        # TODAS las rutas (miles de líneas: `Read` con `offset`/`limit`)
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

Detalle en `.claude/rules/rutas-navegacion.md`. **Agregar una ruta requiere 3 cosas**: la entrada en `paths.ts`, el `createRoute` y **sumarla al `routeTree`** (sin eso no existe). El menú lo decide el backend por rol (`GET /eval-col/my-menus`).

---

## 5. Infraestructura (`src/lib`)

Todo va a un solo gateway (`env.API_URL` = `/api`) y el prefijo elige el servicio; `/eval-col` es el de casi todo. Prefijos, clientes, envelope, auth, helpers y variables de entorno: `.claude/rules/infraestructura-lib.md`. Firma y usos de uno concreto: `pnpm fe use evalCol` / `fe find <nombre>`.

---

## 6. Features

Las que tienen regla propia, que se carga al tocar sus ficheros. Léela antes si solo vas a planear:

| Feature | Qué es | Regla |
|---|---|---|
| `coverage` | Cobertura: matrícula, inscripciones y reservas, actualización de datos, promoción, informes (en `reservations/` y `enrollments/` quedan endpoints `/coverage/...` que solo existen en MSW) | `feature-coverage` |
| `establishment` | Establecimiento, sedes, funcionarios, periodos académicos | `feature-establishment` |
| `academic-management` | Referentes curriculares, informes, asistencia | `feature-academic-management` |
| `planeador` | Actividades, unidades y planilla del docente | `feature-planeador`, `dominio-planeador-asistencia` |
| `gestion-estudiantil` | Observador, convivencia, prevención, inclusión… | `feature-gestion-estudiantil` |
| `administration` | Roles y menús, registro de actividad | `feature-administration` |
| `inicio`, `auth`, `evaluacion-desempeno` | Inicio, login y cuenta, evaluación de desempeño | `feature-inicio`, `feature-auth`, `feature-evaluacion-desempeno` |
| `assistant`, `files` | Chat con el agente, archivos | `feature-otros` |

Acoplamientos aceptados entre features: `arquitectura-reutilizables`.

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

→ `.claude/rules/ui-reglas-13.md` (se carga al tocar vistas y componentes). Antes de entregar una vista, léela y revísala contra esa lista; `pnpm fe audit --changed` cubre las comprobables (max-w, `confirm`, `Select` sin items…). Las más violadas: acciones de fila con `AccionesFila` («Ver detalle» primero), Guardar deshabilitado sin cambios, rojo solo si borra (Inactivar va azul), Sí/No como `Switch`, mayúscula inicial.

## 14. Configuración de Claude (`.claude/`)

- `rules/` (las de ruta se cargan al tocar esos ficheros; `comportamiento.md` siempre): `comportamiento`, `arquitectura-reutilizables`, `permisos`, `offline`, `rendimiento-react`, `ui-intocable`, `ui-reglas-13`, `react-memo`, `mocks-y-contrato`, `tests`, `patrones-{api,listas,formularios}`, `infraestructura-lib`, `rutas-navegacion`, `ci-cd`, `storybook`, `feature-*`, `dominio-planeador-asistencia`.
- `skills/`: `usando-fe-cli`, `verificando-front-rapido`, `leyendo-prototipo`, `consultando-control-escolar`. `agents/`: `front-implementer`, `front-reviewer`, `lector-prototipo`. `hooks/`: guardias de Bash/Edit, avisos tras editar y pistas ante fallos.
- CI: `.github/workflows/react-doctor.yml` (informativo, solo errores nuevos por PR a `dev`).
