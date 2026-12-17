import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import { toDetalleCalidad, toVersionCalidad, type VersionCalidadRow } from "@/features/configuracion-reportes/api/rows-calidad"

export const PARAMETROS_CALIDAD_URL = `${BASE_CONFIGURACION_REPORTES}/parametros-calidad`

/** `GET /configuracion-reportes/parametros-calidad` (R.3.CAL.1): las versiones, la más nueva primero. */
export function useVersionesCalidadQuery() {
  return useQuery({
    queryKey: configuracionReportesKeys.parametrosCalidad.lista,
    queryFn: () => evalCol.getRows<VersionCalidadRow>(PARAMETROS_CALIDAD_URL).then((rows) => rows.map(toVersionCalidad)),
    placeholderData: (prev) => prev,
  })
}

/** `GET /configuracion-reportes/parametros-calidad/:ID` (R.3.CAL.1 a 3): umbral, cortes, edades y ciclos de una versión. */
export function useDetalleCalidadQuery(id: number | null) {
  return useQuery({
    queryKey: configuracionReportesKeys.parametrosCalidad.detalle(id ?? 0),
    queryFn: () => evalCol.getRow<object>(`${PARAMETROS_CALIDAD_URL}/${id}`).then(toDetalleCalidad),
    enabled: id != null,
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
}
