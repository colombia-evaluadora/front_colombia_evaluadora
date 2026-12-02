import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

// Regla 98. `GET /grados/:ID/estudiantes-cursando`: cuántos estudiantes Cursando
// matricula el back al agregar una asignatura obligatoria (o pasarla a Sí).
export async function fetchGradeStudentsCursando(gradeId: number): Promise<number> {
  const [row] = await evalCol.getRows<{ cursando: number }>(
    `/grados/${gradeId}/estudiantes-cursando`,
  )
  return Number(row?.cursando ?? 0)
}

// `GET /plan-asignaturas/:ID/quitar-previa`: estudiantes que la tienen matriculada
// (bloquean) y asignaciones académicas que se eliminan al quitarla.
export interface StudyPlanRemovePreview {
  asignatura: string
  grado: string
  matriculados: number
  asignaciones: number
}

interface RemovePreviewRow {
  asignatura: string
  grado: string
  matriculados: number
  asignaciones: number
}

async function fetchStudyPlanRemovePreview(id: number): Promise<StudyPlanRemovePreview> {
  const [row] = await evalCol.getRows<RemovePreviewRow>(`/plan-asignaturas/${id}/quitar-previa`)
  return {
    asignatura: row?.asignatura ?? "",
    grado: row?.grado ?? "",
    matriculados: Number(row?.matriculados ?? 0),
    asignaciones: Number(row?.asignaciones ?? 0),
  }
}

export function useStudyPlanRemovePreviewQuery(id: number, enabled: boolean) {
  return useQuery({
    queryKey: academicPeriodKeys.studyPlans.removePreview(id),
    queryFn: () => fetchStudyPlanRemovePreview(id),
    enabled,
    staleTime: 0,
  })
}

// `GET /plan-asignaturas/:ID/restricciones-eliminar`: si se puede quitar del plan
// y si se puede eliminar del catálogo (con el motivo cuando no).
interface PlanDeleteRestrictions {
  puedeEliminar: boolean
  puedeRemover: boolean
  motivo: string | null
}

interface PlanDeleteRestrictionsRow {
  puede_eliminar: boolean
  puede_remover: boolean
  motivo: string | null
}

async function fetchPlanDeleteRestrictions(id: number): Promise<PlanDeleteRestrictions> {
  const [row] = await evalCol.getRows<PlanDeleteRestrictionsRow>(
    `/plan-asignaturas/${id}/restricciones-eliminar`,
  )
  if (!row) {
    return {
      puedeEliminar: false,
      puedeRemover: false,
      motivo: "No se pudo verificar si se puede eliminar.",
    }
  }
  return { puedeEliminar: row.puede_eliminar, puedeRemover: row.puede_remover, motivo: row.motivo }
}

export function useStudyPlanDeleteRestrictionsQuery(id: number, enabled: boolean) {
  return useQuery({
    queryKey: academicPeriodKeys.studyPlans.deleteRestrictions(id),
    queryFn: () => fetchPlanDeleteRestrictions(id),
    enabled,
    staleTime: 0,
  })
}
