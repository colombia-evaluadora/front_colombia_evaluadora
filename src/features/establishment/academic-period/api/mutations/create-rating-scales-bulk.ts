import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { BulkCreateRatingScalesRequest } from "@/features/establishment/academic-period/api/types/rating-scales"
import { resolveRatingScaleRefs } from "@/features/establishment/academic-period/api/mutations/resolve-rating-scale-refs"
import { invalidateRatingScaleRelated, relatedKeys } from "./invalidate"

// `fn_escala_guardar_bulk` (id_query 53); devuelve la cantidad creada.
async function createRatingScalesBulk(
  input: BulkCreateRatingScalesRequest
, req?: AxiosRequestConfig): Promise<number> {
  const refs = await resolveRatingScaleRefs(input.scales)
  return api.post("/eval-col/escalas", {
    ACADEMIC_PERIOD_ID: input.academicPeriodId,
    TEACHING_LEVEL_IDS: input.teachingLevelIds,
    // `CAST(:BODY.SCALES AS JSONB)` espera el JSON como string.
    SCALES: JSON.stringify(
      input.scales.map((scale, i) => ({
        nombre: scale.nombre,
        abreviacion: scale.abreviacion,
        tipoId: refs[i].tipoId,
        iconoId: refs[i].iconoId,
        iconoCategoria: refs[i].iconoCategoria,
        notaMaxima: scale.notaMaxima,
        notaMinima: scale.notaMinima,
        notaEquivalente: scale.notaEquivalente,
      }))
    ),
  }, req)
}

interface UseCreateRatingScalesBulkOptions {
  mutationConfig?: MutationConfig<typeof createRatingScalesBulkCola>
}

export function useCreateRatingScalesBulk({
  mutationConfig,
}: UseCreateRatingScalesBulkOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRatingScalesBulkCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateRatingScaleRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createRatingScalesBulkCola = encolable({
  kind: "establecimiento.createRatingScalesBulk",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Crear escalas de valoración", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.ratingScale,
  send: createRatingScalesBulk,
})
