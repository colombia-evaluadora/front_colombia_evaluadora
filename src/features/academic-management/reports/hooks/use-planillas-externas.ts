import { useQueries, type UseQueryResult } from "@tanstack/react-query"

import { planillaExternaQueryOptions } from "@/features/academic-management/reports/api/query/use-externa-query"
import type { FilaPlanillaExterna } from "@/features/academic-management/reports/api/types/externa"

const combinarPlanillas = (resultados: UseQueryResult<FilaPlanillaExterna[]>[]) => resultados.flatMap((r) => r.data ?? [])

/** Una planilla por período real a la vista; la ruta exige INFORMES editar, así que sin permiso no se pide. */
export function usePlanillasExternas(grupoId: number, periodoIds: number[], habilitado: boolean) {
  return useQueries({
    queries: periodoIds.map((periodoId) => ({
      ...planillaExternaQueryOptions({ grupoId, periodoId }),
      enabled: habilitado,
    })),
    combine: combinarPlanillas,
  })
}
