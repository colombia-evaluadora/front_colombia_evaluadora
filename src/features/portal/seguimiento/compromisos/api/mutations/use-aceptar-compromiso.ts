import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"

/** Aceptar el compromiso (W.11, Regla 26): pasa de Pendiente de aceptación a Vigente. */
export function useAceptarCompromiso() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ compromisoId }: { matriculaId: number; compromisoId: number }) =>
      evalCol.postRow(`/portal/seguimiento/compromisos/${compromisoId}/aceptar`, {}),
    onSuccess: (_d, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: seguimientoKeys.compromisos.lista(matriculaId) }),
  })
}
