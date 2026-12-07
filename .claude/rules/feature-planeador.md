---
paths:
  - "src/features/planeador/**"
---

# planeador — Planeador docente (antes CLAUDE.md §6)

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
