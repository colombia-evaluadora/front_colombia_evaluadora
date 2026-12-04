import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { MutationResult } from "@/features/establishment/academic-period/api/types/grade"
import { invalidateGradeRelated, relatedKeys } from "./invalidate"

// `fn_grado_soft_delete` (id_query 59, PUT desde V67).
function deleteGrade(id: number, req?: AxiosRequestConfig): Promise<MutationResult> {
  return api.put(`/eval-col/grados/${id}/eliminar`, undefined, req)
}

interface UseDeleteGradeOptions {
  mutationConfig?: MutationConfig<typeof deleteGradeCola>
}

export function useDeleteGrade({ mutationConfig }: UseDeleteGradeOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteGradeCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateGradeRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteGradeCola = encolable({
  kind: "establecimiento.deleteGrade",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar grado", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.grade,
  send: deleteGrade,
})
