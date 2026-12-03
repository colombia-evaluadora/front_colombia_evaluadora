import { curricularReferenceKeys } from "@/features/academic-management/curricular-references/api/query-keys"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import type { MutationConfig } from "@/lib/react-query"

import { update } from "@/features/academic-management/curricular-references/api/mutations/create"
import type { CurricularReferenceDraft } from "@/features/academic-management/curricular-references/api/types/curricular-reference"

function updateCurricularReference({
  id,
  values,
  previousActive,
}: {
  id: number
  values: CurricularReferenceDraft
  previousActive?: boolean
}, req?: AxiosRequestConfig) {
  return update(id, values, previousActive, req)
}

interface UseUpdateOptions {
  mutationConfig?: MutationConfig<typeof updateCurricularReferenceCola>
}

export function useUpdate({ mutationConfig }: UseUpdateOptions = {}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateCurricularReferenceCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: curricularReferenceKeys.lista })
      queryClient.invalidateQueries({ queryKey: curricularReferenceKeys.detalleAll })
      queryClient.invalidateQueries({ queryKey: ["curricular-reference-areas"] })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateCurricularReferenceCola = encolable({
  kind: "curricular-references.updateCurricularReference",
  entityKey: porId("curricular-references"),
  describe: () => ({ titulo: "Update curricular reference", detalle: "", ruta: "/app" }),
  invalidates: () => [["curricular-references"], ["curricular-reference"], ["curricular-reference-areas"]],
  send: updateCurricularReference,
})
