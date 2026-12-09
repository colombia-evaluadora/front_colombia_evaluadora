import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { estudiantesMeta } from "@/lib/offline/query-meta"

/**
 * `GET /planeador/estudiantes?GRUPO=` (`fn_planeador_estudiantes_candidatos_
 * listar`, V422) — el padrón de matrículas activas de un grupo, para el
 * checklist de "Estudiantes" del form de Actividad. `fn_actividad_crear`/
 * `fn_actividad_actualizar` ya aceptan `FK_TMATRICULAS` (array de
 * `pk_tmatricula`, no de `pk_testudiante`) para asignar la actividad a
 * estudiantes puntuales en vez de todo el grupo — este endpoint es de dónde
 * sale esa lista.
 *
 * Reemplaza a `/planeador/actividades/estudiantes-grupo` (endpoint propio,
 * nunca llegó a mergearse): V422 trajo un endpoint oficial equivalente y más
 * completo — con `ASIGNATURA`/`ACTIVIDAD` opcionales devuelve además
 * `asignado`/`pk_tactividad_estudiante` por fila —, así que no hace falta
 * mantener uno redundante. Acá solo se pide `GRUPO`: `ASIGNATURA` "no
 * recorta la lista" (todos los matriculados del grupo cursan la
 * asignatura, según la documentación del endpoint) y `ACTIVIDAD` es para el
 * caso de EDITAR una actividad ya creada, que este hook no cubre todavía.
 */
interface EstudianteGrupoRow {
  pk_tmatricula: number
  fk_testudiante: number
  estudiante: string
}

export interface MatriculaGrupo {
  /** `PK_TMATRICULA` — lo que viaja en `FK_TMATRICULAS` al crear/editar. */
  id: number
  estudianteId: number
  nombre: string
  /** Grupo del que sale el padrón. */
  grupoId: number
}

function toMatriculaGrupo(row: EstudianteGrupoRow, grupoId: number): MatriculaGrupo {
  return {
    id: row.pk_tmatricula,
    estudianteId: row.fk_testudiante,
    nombre: row.estudiante,
    grupoId,
  }
}

export async function fetchMatriculasGrupo(grupoId: number): Promise<MatriculaGrupo[]> {
  const rows = await evalCol.getRows<EstudianteGrupoRow>(`/planeador/estudiantes?GRUPO=${grupoId}`)
  return rows.map((row) => toMatriculaGrupo(row, grupoId))
}

/** Para pedir el padrón de varios grupos a la vez con `useQueries` (Regla 112). */
export function matriculasGrupoQueryOptions(grupoId: number) {
  return {
    meta: estudiantesMeta(),
    queryKey: planeadorKeys.matriculasGrupo(grupoId),
    queryFn: () => fetchMatriculasGrupo(grupoId),
    staleTime: 1000 * 60,
  }
}

/**
 * `grupoId` en `undefined` deshabilita la consulta — mismo criterio que
 * `useReferenteCurricularQuery`: el campo "Estudiantes" está deshabilitado
 * hasta elegir Grado/Grupo (y Asignatura), así que no tiene sentido pedir
 * el padrón antes de eso.
 */
export function useActividadMatriculasGrupoQuery(grupoId: number | undefined) {
  return useQuery({
    meta: estudiantesMeta(),
    queryKey: grupoId != null ? planeadorKeys.matriculasGrupo(grupoId) : planeadorKeys.matriculasGrupo("none"),
    queryFn: () => fetchMatriculasGrupo(grupoId!),
    enabled: grupoId != null,
    staleTime: 1000 * 60,
  })
}
