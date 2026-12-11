---
paths:
  - "src/features/coverage/**"
---

# coverage — Cobertura (antes CLAUDE.md §6)

Un sub-feature por subdominio: `matricula/`, `reservations/`, `pre-matricula/`, `enrollments/` (inscritos); `shared/` tiene el schema de búsqueda y los ui-mappings comunes:
- **Matrícula** (el más completo y **real**): lista, agregar (~70 campos), detalle, editar, configuración de campos por establecimiento (visible/obligatorio/editable), retirar/reingresar, cambios masivos de sede/grado/grupo (`move-matricula.ts`), homologación. Endpoints `/eval-col/matricula/query`, `/eval-col/cobertura-academica/matricula[/{id}]` (GET detalle, POST/PATCH **multipart**, **PUT = eliminar**, `{id}/retirar|reingresar` PUT). `create-matricula.ts` orquesta: resolver sede/jornada **por nombre** → periodo (`/periodos/resolver-matricula`) → grado → buscar/crear estudiante y acudiente → multipart → documentos extra. Formularios con `useState` + validación manual guiada por la config de campos (decisión documentada en `schema.ts`).
- **Reserva de cupo**, **Pre-matrícula** (prototipo: año 2025→2026 hardcodeado, `onConfirm` con TODO), **Inscritos** (detalle stub): endpoints `/coverage/...` **solo existen en MSW** → no funcionan con mocks apagados.
- Trío a copiar para pantallas de lista: `matricula/components/table/table-matricula.tsx` + `matricula/api/query/use-matricula-query.ts` + `matricula/hooks/use-matricula-filters.ts`.
- Los mocks de matrícula para retirar/eliminar quedaron desactualizados respecto de los paths reales.
