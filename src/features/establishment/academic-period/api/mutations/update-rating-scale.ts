import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type {
  MutationResult,
  UpdateRatingScaleRequest,
} from "@/features/establishment/academic-period/api/types/rating-scales"
import { resolveRatingScaleRefs } from "@/features/establishment/academic-period/api/mutations/resolve-rating-scale-refs"
import { invalidateRatingScaleRelated, relatedKeys } from "./invalidate"

interface UpdateRatingScaleInput {
  codigo: number
  academicPeriodId: number
  values: UpdateRatingScaleRequest
}

// Sin `fn_escala_actualizar`: editar = borrar y recrear (multi-nivel puede dejar huérfanas).
async function updateRatingScale({
  codigo,
  academicPeriodId,
  values,
}: UpdateRatingScaleInput, req?: AxiosRequestConfig): Promise<MutationResult> {
  // Resolver antes de borrar: si falla, la escala no queda borrada sin recrear.
  const [refs] = await resolveRatingScaleRefs([values])
  await api.put(`/eval-col/escalas/${codigo}`, undefined, req)
  return api.post("/eval-col/escalas", {
    ACADEMIC_PERIOD_ID: academicPeriodId,
    TEACHING_LEVEL_IDS: values.teachingLevelIds,
    // Ver create-rating-scales-bulk.ts: JSONB espera STRING, no array anidado.
    SCALES: JSON.stringify([
      {
        nombre: values.nombre,
        abreviacion: values.abreviacion,
        tipoId: refs.tipoId,
        iconoId: refs.iconoId,
        iconoCategoria: refs.iconoCategoria,
        notaMaxima: values.notaMaxima,
        notaMinima: values.notaMinima,
        notaEquivalente: values.notaEquivalente,
      },
    ]),
  }, req)
}

interface UseUpdateRatingScaleOptions {
  mutationConfig?: MutationConfig<typeof updateRatingScaleCola>
}

export function useUpdateRatingScale({ mutationConfig }: UseUpdateRatingScaleOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateRatingScaleCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateRatingScaleRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateRatingScaleCola = encolable({
  kind: "establecimiento.updateRatingScale",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Modificar escala de valoración", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.ratingScale,
  send: updateRatingScale,
})
