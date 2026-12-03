import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface CupoContratadoRow {
  oferente: boolean
  fk_tgrupo: number | null
  cupo_contratado: number
}

// `GET /grados/:ID/cupo-contratado` (Regla 110): si el establecimiento es oferente
// y el Cupo contratado de cada grupo del grado (0 si no se ha definido).
export interface GradeCupoContratado {
  oferente: boolean
  porGrupo: Map<number, number>
}

async function fetchGradeCupoContratado(gradeId: number): Promise<GradeCupoContratado> {
  const rows = await evalCol.getRows<CupoContratadoRow>(`/grados/${gradeId}/cupo-contratado`)
  const porGrupo = new Map<number, number>()
  for (const r of rows)
    if (r.fk_tgrupo != null) porGrupo.set(Number(r.fk_tgrupo), Number(r.cupo_contratado ?? 0))
  return { oferente: rows[0]?.oferente === true, porGrupo }
}

export function useGradeCupoContratadoQuery(gradeId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: academicPeriodKeys.grades.cupoContratado(gradeId ?? "none"),
    queryFn: () => fetchGradeCupoContratado(gradeId as number),
    enabled: enabled && gradeId != null,
    staleTime: 0,
  })
}
