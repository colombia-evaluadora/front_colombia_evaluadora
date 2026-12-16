import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { documentoUrl } from "@/features/configuracion-reportes/api/query/use-documento-query"
import { toDocumentoDetalle, toGuardarBody, type DocumentoDetalleRow, type SeccionesModificadas } from "@/features/configuracion-reportes/api/rows"
import type { BorradorDocumento, DocumentoRef } from "@/features/configuracion-reportes/api/types"

export interface GuardarDocumentoVars {
  ref: DocumentoRef
  borrador: BorradorDocumento
  cambios: SeccionesModificadas
}

/** `PUT /configuracion-reportes/documentos/:ID`: guarda las secciones modificadas en una transacción y devuelve el documento como el detalle. */
export const guardarDocumento = ({ ref, borrador, cambios }: GuardarDocumentoVars) =>
  evalCol.putRow<DocumentoDetalleRow>(documentoUrl(ref), toGuardarBody(ref, borrador, cambios)).then(toDocumentoDetalle)

export const useGuardarDocumento = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarDocumento> } = {}) => {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarDocumento,
    ...rest,
    onSuccess: (detalle, vars, ...args) => {
      queryClient.setQueryData(configuracionReportesKeys.documentos.detalle(vars.ref), detalle)
      void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.documentos.listas })
      onSuccess?.(detalle, vars, ...args)
    },
  })
}
