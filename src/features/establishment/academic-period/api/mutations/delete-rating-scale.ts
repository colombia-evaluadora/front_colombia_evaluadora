import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { MutationResult } from "@/features/establishment/academic-period/api/types/rating-scales"
import { invalidateRatingScaleRelated, relatedKeys } from "./invalidate"

// `fn_escala_eliminar` (id_query 54); el SSO no admite DELETE.
function deleteRatingScale(codigo: number, req?: AxiosRequestConfig): Promise<MutationResult> {
  return api.put(`/eval-col/escalas/${codigo}`, undefined, req)
}

interface UseDeleteRatingScaleOptions {
  mutationConfig?: MutationConfig<typeof deleteRatingScaleCola>
}

export function useDeleteRatingScale({ mutationConfig }: UseDeleteRatingScaleOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteRatingScaleCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateRatingScaleRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteRatingScaleCola = encolable({
  kind: "establecimiento.deleteRatingScale",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar escala de valoración", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.ratingScale,
  send: deleteRatingScale,
})
