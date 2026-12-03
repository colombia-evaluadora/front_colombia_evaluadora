import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { BulkDeleteResult } from "@/features/establishment/academic-period/api/utils/bulk-delete-result"
import { invalidateAcademicPeriodRelated, relatedKeys } from "./invalidate"

// `fn_periodo_bulk_delete`, atómico, expuesto como PUT.
function deleteAcademicPeriodsBulk(ids: number[], req?: AxiosRequestConfig): Promise<BulkDeleteResult> {
  return api.put("/eval-col/periodos-academicos", { IDS: ids }, req)
}

interface UseDeleteAcademicPeriodsBulkOptions {
  mutationConfig?: MutationConfig<typeof deleteAcademicPeriodsBulkCola>
}

export function useDeleteAcademicPeriodsBulk({
  mutationConfig,
}: UseDeleteAcademicPeriodsBulkOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteAcademicPeriodsBulkCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateAcademicPeriodRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteAcademicPeriodsBulkCola = encolable({
  kind: "establecimiento.deleteAcademicPeriodsBulk",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar períodos académicos", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.academicPeriod,
  send: deleteAcademicPeriodsBulk,
})
