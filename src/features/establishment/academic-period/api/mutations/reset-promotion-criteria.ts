import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface ResetPromotionCriteriaInput {
  academicPeriodId: number
  gradeId: number
}

// `fn_criterio_prom_restablecer`: da de baja el criterio propio del grado, que
// vuelve a heredar el del período (y sus cambios futuros). Devuelve el id dado
// de baja, o null si el grado no tenía propio.
function resetPromotionCriteria({ academicPeriodId, gradeId }: ResetPromotionCriteriaInput, req?: AxiosRequestConfig) {
  return api.put(`/eval-col/periodos/${academicPeriodId}/criterio-promocion/restablecer`, {
    FK_GRADO: gradeId,
  }, req)
}

interface UseResetPromotionCriteriaOptions {
  mutationConfig?: MutationConfig<typeof resetPromotionCriteriaCola>
}

export function useResetPromotionCriteria({ mutationConfig }: UseResetPromotionCriteriaOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: resetPromotionCriteriaCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: academicPeriodKeys.promotionCriteria.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const resetPromotionCriteriaCola = encolable({
  kind: "establecimiento.resetPromotionCriteria",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Restablecer criterios de promoción", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => [academicPeriodKeys.promotionCriteria.all],
  send: resetPromotionCriteria,
})
