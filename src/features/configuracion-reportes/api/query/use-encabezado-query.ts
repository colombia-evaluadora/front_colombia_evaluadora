import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toEncabezadoPie, toEncabezadoQuery, type EncabezadoPieRow } from "@/features/configuracion-reportes/api/rows-encabezado"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import type { EncabezadoRef } from "@/features/configuracion-reportes/api/types"

export const ENCABEZADO_URL = `${BASE_CONFIGURACION_REPORTES}/encabezado-pie`

export const fetchEncabezado = (ref: EncabezadoRef) =>
  evalCol.getRow<EncabezadoPieRow>(`${ENCABEZADO_URL}${toEncabezadoQuery(ref)}`).then(toEncabezadoPie)

/** `GET /configuracion-reportes/encabezado-pie` (R.1.ENC.1): el encabezado y pie del establecimiento con los datos de la vista previa. */
export function useEncabezadoQuery(ref: EncabezadoRef, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.encabezado(ref),
    queryFn: () => fetchEncabezado(ref),
    // Lo que se edita vive en el formulario: un refetch al volver a la ventana no debe pisar el borrador.
    refetchOnWindowFocus: false,
    enabled,
  })
}
