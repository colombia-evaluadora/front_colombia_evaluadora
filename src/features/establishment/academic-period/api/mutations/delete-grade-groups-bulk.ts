import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { BulkDeleteResult } from "@/features/establishment/academic-period/api/utils/bulk-delete-result"
import { invalidateGradeGroupRelated } from "./invalidate"

interface DeleteGradeGroupsBulkInput {
  ids: number[]
}

// `POST /eval-col/grupos/bulk-delete` (`fn_grupo_bulk_delete`).
function deleteGradeGroupsBulk({ ids }: DeleteGradeGroupsBulkInput, req?: AxiosRequestConfig): Promise<BulkDeleteResult> {
  return api.post("/eval-col/grupos/bulk-delete", { IDS: ids }, req)
}

interface UseDeleteGradeGroupsBulkOptions {
  mutationConfig?: MutationConfig<typeof deleteGradeGroupsBulkCola>
}

export function useDeleteGradeGroupsBulk({ mutationConfig }: UseDeleteGradeGroupsBulkOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteGradeGroupsBulkCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateGradeGroupRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteGradeGroupsBulkCola = encolable({
  kind: "establecimiento.deleteGradeGroupsBulk",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete grade groups bulk", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: deleteGradeGroupsBulk,
})
