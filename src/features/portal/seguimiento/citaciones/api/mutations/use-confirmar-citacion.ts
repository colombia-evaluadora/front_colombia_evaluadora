import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"

/** Confirmar que recibió la citación (W.10): pasa de Programada a Confirmada. */
export function useConfirmarCitacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ citacionId }: { matriculaId: number; citacionId: number }) =>
      evalCol.postRow(`/portal/seguimiento/citaciones/${citacionId}/confirmar`, {}),
    onSuccess: (_d, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: seguimientoKeys.citaciones.lista(matriculaId) }),
  })
}
