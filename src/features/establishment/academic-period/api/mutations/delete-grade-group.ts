import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { MutationResult } from "@/features/establishment/academic-period/api/types/grade-group"
import { invalidateGradeGroupRelated, relatedKeys } from "./invalidate"

// `fn_grupo_soft_delete` (id_query 64, PUT desde V68); usa el PK real.
function deleteGradeGroup(id: number, req?: AxiosRequestConfig): Promise<MutationResult> {
  return api.put(`/eval-col/grupos/${id}/eliminar`, undefined, req)
}

interface UseDeleteGradeGroupOptions {
  mutationConfig?: MutationConfig<typeof deleteGradeGroupCola>
}

export function useDeleteGradeGroup({ mutationConfig }: UseDeleteGradeGroupOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteGradeGroupCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateGradeGroupRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteGradeGroupCola = encolable({
  kind: "establecimiento.deleteGradeGroup",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar grupo", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.gradeGroup,
  send: deleteGradeGroup,
})
