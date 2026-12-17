import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import {
  toDatoOpcion,
  toEquivalencia,
  toReporteDetalle,
  toReporteResumen,
  toReportesQuery,
  type DatoOpcionRow,
  type EquivalenciaRow,
  type ReporteRow,
} from "@/features/configuracion-reportes/api/rows-reportes-externos"
import type { ReportesParams } from "@/features/configuracion-reportes/api/types-reportes-externos"
import { selectCategoryQueryOptions, type SelectCategoryRow } from "@/features/establishment/academic-period/api/query/fetch-select-category"

export const REPORTES_EXTERNOS_URL = `${BASE_CONFIGURACION_REPORTES}/reportes-externos`

/** `GET /configuracion-reportes/reportes-externos` (R.3.REP.1): versiones de reportes con página, orden y filtros del servidor. */
export function useReportesExternosQuery(params: ReportesParams, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.reportesExternos.lista(params),
    queryFn: () =>
      evalCol
        .getRows<ReporteRow>(`${REPORTES_EXTERNOS_URL}?${toReportesQuery(params)}`)
        .then((rows) => toPaginated(rows, { pageSize: params.pageSize, map: toReporteResumen })),
    placeholderData: (prev) => prev,
    enabled,
  })
}

/** `GET /configuracion-reportes/reportes-externos/:ID` (R.3.CFG.1): cabecera y columnas. */
export function useReporteExternoQuery(id: number) {
  return useQuery({
    queryKey: configuracionReportesKeys.reportesExternos.detalle(id),
    queryFn: () => evalCol.getRow<object>(`${REPORTES_EXTERNOS_URL}/${id}`).then(toReporteDetalle),
    // Lo que se edita vive en el formulario: un refetch al volver a la ventana no debe pisar el borrador.
    refetchOnWindowFocus: false,
  })
}

/** `GET .../reportes-externos/datos-opciones?UNIDAD=`: el catálogo de datos de la unidad para «Dato de la plataforma». */
export function useDatosOpcionesQuery(unidad: number | null) {
  return useQuery({
    queryKey: configuracionReportesKeys.reportesExternos.datos(unidad ?? 0),
    queryFn: () => evalCol.getRows<DatoOpcionRow>(`${REPORTES_EXTERNOS_URL}/datos-opciones?UNIDAD=${unidad}`).then((rows) => rows.map(toDatoOpcion)),
    enabled: unidad != null,
    staleTime: 5 * 60_000,
  })
}

/** `GET .../:ID/columnas/:COLUMNA/equivalencias` (R.3.CFG.4): los valores activos de la lista del dato con su código. */
export function useEquivalenciasQuery(id: number, columna: number) {
  return useQuery({
    queryKey: configuracionReportesKeys.reportesExternos.equivalencias(id, columna),
    queryFn: () =>
      evalCol.getRows<EquivalenciaRow>(`${REPORTES_EXTERNOS_URL}/${id}/columnas/${columna}/equivalencias`).then((rows) => rows.map(toEquivalencia)),
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
}

const toOpcionesPk = (rows: SelectCategoryRow[]) => rows.map((r) => ({ id: r.pk_lista_valor, valor: r.valor, nombre: r.nombre }))

/** Valores de una lista con su pk (la unidad, el formato y el grado viajan por pk). */
export function useListaPkQuery(categoria: string) {
  return useQuery({ ...selectCategoryQueryOptions(categoria), select: toOpcionesPk })
}
