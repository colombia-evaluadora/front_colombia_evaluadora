import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { BulkDeleteResult } from "@/features/establishment/academic-period/api/utils/bulk-delete-result"
import { invalidateEvaluationPeriodRelated, relatedKeys } from "./invalidate"

// Borrado en lote por PK, en una sola request atómica (`fn_periodo_eval_bulk_delete`).
function deleteEvaluationPeriodsBulk(ids: number[], req?: AxiosRequestConfig): Promise<BulkDeleteResult> {
  return api.post("/eval-col/periodo-evaluacion/bulk-delete", { IDS: ids }, req)
}

interface UseDeleteEvaluationPeriodsBulkOptions {
  mutationConfig?: MutationConfig<typeof deleteEvaluationPeriodsBulkCola>
}

export function useDeleteEvaluationPeriodsBulk({
  mutationConfig,
}: UseDeleteEvaluationPeriodsBulkOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteEvaluationPeriodsBulkCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateEvaluationPeriodRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteEvaluationPeriodsBulkCola = encolable({
  kind: "establecimiento.deleteEvaluationPeriodsBulk",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar períodos de evaluación", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.evaluationPeriod,
  send: deleteEvaluationPeriodsBulk,
})
