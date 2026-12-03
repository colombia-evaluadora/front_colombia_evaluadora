import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { MutationResult } from "@/features/establishment/academic-period/api/types/study-plan"
import { invalidateStudyPlanRelated, relatedKeys } from "./invalidate"

// `fn_plan_eliminar` (id_query 74, PUT desde V68).
function deleteStudyPlanItem(codigo: number, req?: AxiosRequestConfig): Promise<MutationResult> {
  return api.put(`/eval-col/plan-asignaturas/${codigo}/eliminar`, undefined, req)
}

interface UseDeleteStudyPlanItemOptions {
  mutationConfig?: MutationConfig<typeof deleteStudyPlanItemCola>
}

export function useDeleteStudyPlanItem({ mutationConfig }: UseDeleteStudyPlanItemOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteStudyPlanItemCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateStudyPlanRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteStudyPlanItemCola = encolable({
  kind: "establecimiento.deleteStudyPlanItem",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Quitar asignatura del plan de estudio", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.studyPlan,
  send: deleteStudyPlanItem,
})
