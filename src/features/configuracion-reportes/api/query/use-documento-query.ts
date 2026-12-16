import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toDocumentoDetalle, type DocumentoDetalleRow } from "@/features/configuracion-reportes/api/rows"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import type { DocumentoRef } from "@/features/configuracion-reportes/api/types"

export const documentoUrl = ({ id }: DocumentoRef) => `${BASE_CONFIGURACION_REPORTES}/documentos/${id}`

export const fetchDocumento = (ref: DocumentoRef) =>
  evalCol
    .getRow<DocumentoDetalleRow>(`${documentoUrl(ref)}${ref.establecimiento != null ? `?ESTABLECIMIENTO=${ref.establecimiento}` : ""}`)
    .then(toDocumentoDetalle)

/** `GET /configuracion-reportes/documentos/:ID` (R.1.TEX, FIR): el documento con sus pestañas y los valores efectivos de cada una. */
export function useDocumentoQuery(ref: DocumentoRef, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.documentos.detalle(ref),
    queryFn: () => fetchDocumento(ref),
    // Lo que se edita vive en el formulario: un refetch al volver a la ventana no debe pisar el borrador.
    refetchOnWindowFocus: false,
    // Sin caché entre visitas: al abrir el detalle se muestra la carga y no un estado viejo del listado
    // mientras se refresca.
    gcTime: 0,
    enabled,
  })
}
