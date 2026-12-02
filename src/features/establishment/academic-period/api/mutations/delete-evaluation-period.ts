import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidateEvaluationPeriodRelated, relatedKeys } from "./invalidate"

interface DeleteEvaluationPeriodInput {
  // PK real; el PK es único, así que no hace falta desambiguar por periodo.
  id: number
}

// `fn_periodo_eval_soft_delete`: soft delete expuesto como PUT.
function deleteEvaluationPeriod({
  id,
}: DeleteEvaluationPeriodInput, req?: AxiosRequestConfig): Promise<unknown> {
  return api.put(`/eval-col/periodo-evaluacion/${id}`, undefined, req)
}

interface UseDeleteEvaluationPeriodOptions {
  mutationConfig?: MutationConfig<typeof deleteEvaluationPeriodCola>
}

export function useDeleteEvaluationPeriod({
  mutationConfig,
}: UseDeleteEvaluationPeriodOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteEvaluationPeriodCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateEvaluationPeriodRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteEvaluationPeriodCola = encolable({
  kind: "establecimiento.deleteEvaluationPeriod",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar período de evaluación", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.evaluationPeriod,
  send: deleteEvaluationPeriod,
})
