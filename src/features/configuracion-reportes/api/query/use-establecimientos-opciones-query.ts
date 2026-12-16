import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toEstablecimientoOpcion, type EstablecimientoOpcionRow } from "@/features/configuracion-reportes/api/rows"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"

export const fetchEstablecimientosOpciones = () =>
  evalCol.getRows<EstablecimientoOpcionRow>(`${BASE_CONFIGURACION_REPORTES}/establecimientos-opciones`).then((rows) => rows.map(toEstablecimientoOpcion))

/** `GET /configuracion-reportes/establecimientos-opciones` (R.1.LIS.3): todos para el Superadministrador, el suyo para los demás. */
export function useEstablecimientosOpcionesQuery(enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.establecimientos,
    queryFn: fetchEstablecimientosOpciones,
    staleTime: Infinity,
    enabled,
  })
}
