---
paths:
  - "src/features/assistant/**"
  - "src/features/files/**"
---

# Otros (antes CLAUDE.md §6)

- `assistant`: chat con el agente de ai-control-service (`/api/ai/agente/**`, SSE). Cada mensaje manda `contextoUi` (ruta, filtros, parámetros y formularios abiertos con valor/error/opciones); el agente responde acciones de UI (`lib/acciones-ui.ts`) que el front revalida y aplica. **Nunca envía un formulario**: rellena y la persona guarda.
  - **Navegación interna**: `lib/catalogo-rutas.ts` (fuente única de subrutas: agregar, editar/$id, detalle/$id, search como `?actividad=`/`?tab=`, con menú TMENU y permiso `ver|crear|editar`). El backend usa una copia JSON: al cambiar el catálogo, regenerala con `node --experimental-strip-types scripts/catalogo-rutas-json.ts > <sso>/ai-control-service/src/main/resources/agente/catalogo-rutas.json`. `lib/navegacion-ui.ts` revalida contra el router (`validateSearch` zod) y `/usuarios/permisos-menu` antes de navegar. Ruta nueva que el agente deba abrir → entrada en el catálogo (el test `catalogo-rutas.test.ts` exige que exista en `paths.ts`).
  - **Formularios**: TanStack Form → `useFormularioTanstackAsistente(form, { codigo, entidad, campos, bloqueado })` (`lib/formulario-tanstack.ts`; usa `form.setFieldValue`, nunca el DOM). Forms con `useState` → `useFormularioAsistente` a mano (ej. `coverage/matricula/hooks/use-asistente-matricula.ts`). El `codigo` debe estar en `CodigoFormularioAgente` **y** en el backend (`FormulariosFront` en código o `ai.ui_formulario`); si no, solo se lee. Sin registro, `lib/lectura-dom.ts` lee el form visible por aria/labels como `pantalla.lectura` (solo lectura). Registrados: funcionario, actividad y unidad del planeador, periodo académico, matrícula.
- `files`: `useArchivoViewUrl` (token de vista de 5 min, refetch 1 min antes) + `ArchivoImage`.
