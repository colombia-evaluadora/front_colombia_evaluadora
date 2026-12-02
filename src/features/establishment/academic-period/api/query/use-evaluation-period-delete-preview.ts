import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

// `GET /periodo-evaluacion/:ID/eliminar-previa` (`fn_periodo_eval_eliminar_previa`,
// Regla 102): lo que dice la confirmación de Eliminar y si hay que mostrar el bloqueo.
export interface EvaluationPeriodDeletePreview {
  nombre: string
  actividades: number
  asistencias: number
  tieneCalificaciones: boolean
}

interface DeletePreviewRow {
  nombre: string
  actividades: number
  asistencias: number
  tiene_calificaciones: boolean
}

async function fetchDeletePreview(id: number): Promise<EvaluationPeriodDeletePreview> {
  const raw = await api.get<{ rows: DeletePreviewRow[] }>(
    `/eval-col/periodo-evaluacion/${id}/eliminar-previa`,
  )
  const row = raw.rows?.[0]
  return {
    nombre: row?.nombre ?? "",
    actividades: row?.actividades ?? 0,
    asistencias: row?.asistencias ?? 0,
    tieneCalificaciones: row?.tiene_calificaciones === true,
  }
}

// Solo con el diálogo abierto: si no, sería una petición por fila de la tabla.
export function useEvaluationPeriodDeletePreview(id: number, enabled: boolean) {
  return useQuery({
    queryKey: academicPeriodKeys.evaluationPeriods.deletePreview(id),
    queryFn: () => fetchDeletePreview(id),
    enabled,
    staleTime: 0,
  })
}
