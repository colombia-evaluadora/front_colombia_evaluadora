import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import { toRestablecerBody } from "@/features/configuracion-reportes/api/rows"
import type { DocumentoRef } from "@/features/configuracion-reportes/api/types"

/** `POST /configuracion-reportes/documentos/:ID/restablecer` (R.1.ACC.2): el documento vuelve a la plantilla base. */
export const restablecerDocumento = (ref: DocumentoRef) =>
  evalCol.postRow<unknown>(`${BASE_CONFIGURACION_REPORTES}/documentos/${ref.id}/restablecer`, toRestablecerBody(ref))

export const useRestablecerDocumento = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof restablecerDocumento> } = {}) => {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: restablecerDocumento,
    ...rest,
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.documentos.all })
      onSuccess?.(...args)
    },
  })
}
