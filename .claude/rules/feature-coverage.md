---
paths:
  - "src/features/coverage/**"
---

# coverage — Cobertura

Todo va al back real por `/eval-col/...`, con mocks de MSW equivalentes. Solo `reservations/` y `enrollments/` son restos del prototipo (abajo). Contratos y reglas pedidos al back: `docs/matricula/pendientes-back.md`; puede ir por detrás, comprueba en el SSO antes de dar algo por pendiente.

| Subfeature | Ruta bajo `/app/cobertura` | Qué es | Endpoints |
|---|---|---|---|
| `matricula/` | `matricula` | Lista, alta, detalle, edición, configuración de campos, importaciones | `/matricula/query`, `/matricula/configuracion`, `/cobertura-academica/matricula` |
| `inscripcion-reservas/` | `inscritos` | Pestañas Reservas de cupo, Inscripciones y Configuración | `/cobertura-academica/{reservas-cupo,inscripciones,entidad-territorial}` |
| `matricula-complementaria/` | `matricula-complementaria` | Pestañas Convocatorias, Postulaciones, Convenios y Continuidad | `/cobertura-academica/matricula-complementaria/*` |
| `promocion-nivelacion/` | `promocion-nivelacion` | Pestañas Reprobados y Áreas pendientes | `/cobertura-academica/promocion-nivelacion` |
| `actualizacion-datos/` | `actualizacion-datos` | Pestañas Configuración y Solicitudes | `/cobertura-academica/actualizacion-datos` |
| `informes-reportes/` | `informes-reportes` | Un selector (`?informe=`) con todos los informes, SIMAT y C600 | `/informes-reportes/*` |

`reserva-de-cupo` solo redirige a `inscritos`. Las pestañas y los filtros van en la URL (`api/schema.ts` de cada subfeature).

## Matrícula

- **Detalle, alta y edición:** `/cobertura-academica/matricula[/{id}]`; POST y PATCH son **multipart**.
- **No se elimina: se anula** (`POST {id}/anular`, `solicitud-retiro.ts`), que es distinto de retirar.
- **Retirar, reingresar, cambiar de grupo o de grado y carnés** van por lote (`/matricula/lote/*`, `api/acciones-lote.ts`), normalmente con una consulta `/previa` antes de confirmar. Reactivar una sola: `api/reactivar.ts`.
- **`create-matricula.ts` orquesta el alta:** sede y jornada **por nombre** → período (el elegido o `/periodos/resolver-matricula`) → grado → buscar o crear estudiante y acudiente → multipart → otros documentos → asignaturas → solicitud de retiro. Es **una sola operación de la cola offline** y guarda su avance: un reintento no repite pasos hechos. Un paso nuevo tiene que marcar el suyo.
- **Formularios con `useState`**, no TanStack Form, con validación guiada por la configuración de campos.
- **La configuración de campos se empareja por posición** (sección + índice), no por nombre: reordenar `utils/matricula-field-catalog.ts` la rompe sin error. El porqué está en `utils/matricula-field-settings.ts`.
- **Keys solo desde `matriculaKeys`** y, al guardar, `invalidarMatriculas` (`api/query-keys.ts`). Los demás subfeatures declaran su factory junto a sus queries.
- **Trío a copiar para una lista:** `components/table/table-matricula.tsx` + `api/query/use-matricula-query.ts` + `hooks/use-matricula-filters.ts`.

## Permisos

- Menús: `MATRICULA`, `INSCRIPCIONES`, `MATRICULA_COMPLEMENTARIA`, `PROMOCION_NIVELACION`, `ACTUALIZACION_DATOS`.
- Además del menú, matrícula usa `useMatriculaCapacidades` (el back decide operar, cambiar de grado y reactivar) y promoción `usePermisosPromocion`.
- La gestión de la entidad territorial (Sección 3.10) y las acciones de la secretaría en Informes están en PIGSE, no aquí. Del back solo se lee `entidad-territorial/contexto` (alcance de los roles territoriales).

## Restos del prototipo

- `reservations/` y `enrollments/` llaman a `/coverage/...`, que **solo existe en MSW**. No los copies ni los amplíes: lo vigente es `inscripcion-reservas/`.
- No se pueden borrar sin más: el tipo `EducationLevel` de `reservations/` lo usa matrícula, `register-handlers.ts` importa las mutaciones de `enrollments/` y su página de detalle («Pendiente de implementar») sigue en el router.

## Mocks

El handler de `/matricula/importaciones` va **antes** que `matriculaHandlers` en `mocks/handlers/index.ts`: si no, `/matricula/:id` se lo traga. Lo mismo con cualquier ruta fija nueva bajo `/matricula/`.
