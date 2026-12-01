import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { MutationResult } from "@/features/establishment/academic-period/api/types/academic-period"
import { invalidateAcademicPeriodRelated } from "./invalidate"

// Soft delete expuesto como PUT.
function deleteAcademicPeriod(id: number, req?: AxiosRequestConfig): Promise<MutationResult> {
  return api.put(`/eval-col/periodos-academicos/${id}`, undefined, req)
}

interface UseDeleteAcademicPeriodOptions {
  mutationConfig?: MutationConfig<typeof deleteAcademicPeriodCola>
}

export function useDeleteAcademicPeriod({ mutationConfig }: UseDeleteAcademicPeriodOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteAcademicPeriodCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateAcademicPeriodRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteAcademicPeriodCola = encolable({
  kind: "establecimiento.deleteAcademicPeriod",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete academic period", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: deleteAcademicPeriod,
})
