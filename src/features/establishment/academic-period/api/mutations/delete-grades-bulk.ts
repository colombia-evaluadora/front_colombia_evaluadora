import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { BulkDeleteResult } from "@/features/establishment/academic-period/api/utils/bulk-delete-result"
import { invalidateGradeRelated } from "./invalidate"

// `fn_grado_bulk_delete` (id_query 69, PUT desde V67); body con `IDS`.
function deleteGradesBulk(ids: number[], req?: AxiosRequestConfig): Promise<BulkDeleteResult> {
  return api.put("/eval-col/grados/eliminacion-masiva", { IDS: ids }, req)
}

interface UseDeleteGradesBulkOptions {
  mutationConfig?: MutationConfig<typeof deleteGradesBulkCola>
}

export function useDeleteGradesBulk({ mutationConfig }: UseDeleteGradesBulkOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteGradesBulkCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateGradeRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteGradesBulkCola = encolable({
  kind: "establecimiento.deleteGradesBulk",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete grades bulk", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: deleteGradesBulk,
})
