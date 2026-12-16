import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toDocumentoResumen, toDocumentosQuery, type DocumentoRow } from "@/features/configuracion-reportes/api/rows"
import type { DocumentosParams } from "@/features/configuracion-reportes/api/types"

export const BASE_CONFIGURACION_REPORTES = "/configuracion-reportes"

export const fetchDocumentos = (params: DocumentosParams) =>
  evalCol
    .getRows<DocumentoRow>(`${BASE_CONFIGURACION_REPORTES}/documentos?${toDocumentosQuery(params)}`)
    .then((rows) => toPaginated(rows, { pageSize: params.pageSize, map: toDocumentoResumen }))

/** `GET /configuracion-reportes/documentos` (R.1.LIS): los documentos del establecimiento con su estado. */
export function useDocumentosQuery(params: DocumentosParams, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.documentos.lista(params),
    queryFn: () => fetchDocumentos(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}
