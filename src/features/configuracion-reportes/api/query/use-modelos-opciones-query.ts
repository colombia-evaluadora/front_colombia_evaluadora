import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toModeloGrafico, type ModeloOpcionRow } from "@/features/configuracion-reportes/api/rows"
import { documentoUrl } from "@/features/configuracion-reportes/api/query/use-documento-query"
import type { DocumentoRef } from "@/features/configuracion-reportes/api/types"

export const fetchModelosOpciones = (ref: DocumentoRef) =>
  evalCol.getRows<ModeloOpcionRow>(`${documentoUrl(ref)}/modelos-opciones`).then((rows) => rows.map(toModeloGrafico))

/** `GET /configuracion-reportes/documentos/:ID/modelos-opciones` (R.1.PRE.1): los modelos gráficos Activos del documento, el predeterminado primero. */
export function useModelosOpcionesQuery(ref: DocumentoRef, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.documentos.modelos(ref),
    queryFn: () => fetchModelosOpciones(ref),
    staleTime: 60_000,
    enabled,
  })
}
