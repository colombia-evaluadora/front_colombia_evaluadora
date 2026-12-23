import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"

/** Aceptar el plan Propuesto (W.13, Regla 18, V650): pasa a Activo con canal Portal. */
export function useAceptarPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId }: { matriculaId: number; planId: number }) =>
      evalCol.postRow(`/portal/prevencion/planes/${planId}/aceptar`, {}),
    onSuccess: (_d, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: seguimientoKeys.plan.preventivo(matriculaId) }),
  })
}
