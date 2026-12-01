import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { BulkDeleteResult } from "@/features/establishment/academic-period/api/utils/bulk-delete-result"
import { invalidateStudyPlanRelated } from "./invalidate"

interface DeleteStudyPlanItemsBulkInput {
  ids: number[]
}

// `POST /eval-col/plan-asignaturas/bulk-delete` (`fn_plan_asignatura_bulk_delete`).
function deleteStudyPlanItemsBulk({ ids }: DeleteStudyPlanItemsBulkInput, req?: AxiosRequestConfig): Promise<BulkDeleteResult> {
  return api.post("/eval-col/plan-asignaturas/bulk-delete", { IDS: ids }, req)
}

interface UseDeleteStudyPlanItemsBulkOptions {
  mutationConfig?: MutationConfig<typeof deleteStudyPlanItemsBulkCola>
}

export function useDeleteStudyPlanItemsBulk({
  mutationConfig,
}: UseDeleteStudyPlanItemsBulkOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteStudyPlanItemsBulkCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateStudyPlanRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteStudyPlanItemsBulkCola = encolable({
  kind: "establecimiento.deleteStudyPlanItemsBulk",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete study plan items bulk", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: deleteStudyPlanItemsBulk,
})
