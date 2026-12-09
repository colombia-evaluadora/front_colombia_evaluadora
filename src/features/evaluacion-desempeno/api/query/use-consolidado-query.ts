import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import {
  toAvanceConsolidado,
  toResultadoConsolidado,
  type AvanceConsolidadoRow,
  type ResultadoConsolidadoRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { ConsolidadoParams, ResultadosConsolidadoParams } from "@/features/evaluacion-desempeno/api/types"

// --- Consolidado (D.4; contrato §6) ------------------------------------------------------------------------------

/** Filtros del avance (exportado: los reusa Exportar). */
export const toAvanceBody = (p: ConsolidadoParams) => ({
  CICLO: p.ciclo,
  BUSCAR: p.buscar.trim(),
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

/** Filtros de los resultados agregados (exportado: los reusa Exportar). */
export const toResultadosBody = (p: ResultadosConsolidadoParams) => ({ ...toAvanceBody(p), AGRUPAR_POR: p.agrupar })

export const fetchAvanceConsolidado = (p: ConsolidadoParams) =>
  evalCol
    .postRows<AvanceConsolidadoRow>(`${BASE_DESEMPENO}/consolidado/avance`, toAvanceBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toAvanceConsolidado }))

export const fetchResultadosConsolidado = (p: ResultadosConsolidadoParams) =>
  evalCol
    .postRows<ResultadoConsolidadoRow>(`${BASE_DESEMPENO}/consolidado/resultados`, toResultadosBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toResultadoConsolidado }))

/**
 * `POST /consolidado/avance` (D.4.CON.1): cantidades por estado de cada ciclo de los establecimientos del alcance
 * (el propio para el Administrador del establecimiento; los de su alcance para los territoriales). Sin nombres.
 */
export function useAvanceConsolidadoQuery(params: ConsolidadoParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.consolidado.avance(params),
    queryFn: () => fetchAvanceConsolidado(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

/**
 * `POST /consolidado/resultados` (D.4.CON.2): distribución por nivel de las evaluaciones En firme, agrupada. El back
 * reserva las celdas (`lib/consolidado.ts`): llegan en null con su motivo y el front escribe «Reservado».
 */
export function useResultadosConsolidadoQuery(params: ResultadosConsolidadoParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.consolidado.resultados(params),
    queryFn: () => fetchResultadosConsolidado(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}
