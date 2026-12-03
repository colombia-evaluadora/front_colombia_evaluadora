import { downloadReport } from "@/lib/report-client"
import { toSingleSort } from "@/lib/query-request-mapping"
import type { ExportFormat } from "@/features/establishment/institution/api/types/export"
import { toReservasCupoFilters } from "@/features/coverage/inscripcion-reservas/api/query/use-reservas-cupo-query"
import type {
  PeriodoInscripciones,
  ReservasCupoQueryRequest,
} from "@/features/coverage/inscripcion-reservas/api/types/reserva-cupo"

/** Exportar (C.3.RES.6): la misma lista sin paginar, con los filtros y el orden de la pestaña. */
export function exportarReservasCupo(
  ee: number,
  params: ReservasCupoQueryRequest,
  periodos: PeriodoInscripciones[],
  format: ExportFormat,
  columns?: string[],
  ids?: string[],
) {
  const sort = toSingleSort(params.sorting)
  return downloadReport("reservas-cupo", {
    format,
    filters: {
      FK_TESTABLECIMIENTO: ee,
      ...toReservasCupoFilters(params, periodos),
      IDS: ids?.length ? ids.map(Number) : undefined,
    },
    sorting: { ID: sort.id, DESC: sort.desc },
    columns,
  })
}
