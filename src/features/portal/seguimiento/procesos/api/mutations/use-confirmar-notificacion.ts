import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"

/** Confirmar recibido (W.12): de los cargos, de la decisión o de la resolución de un recurso. Idempotente. */
export function useConfirmarNotificacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ notificacionId }: { matriculaId: number; notificacionId: number }) =>
      evalCol.postRow(`/portal/seguimiento/procesos/notificaciones/${notificacionId}/confirmar`, {}),
    onSuccess: (_d, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: seguimientoKeys.procesos.lista(matriculaId) }),
  })
}
