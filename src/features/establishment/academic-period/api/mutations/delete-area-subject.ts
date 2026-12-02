import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { MutationResult } from "@/features/establishment/academic-period/api/types/area-subject"
import { invalidateAreaSubjectRelated, relatedKeys } from "./invalidate"

function deleteAreaSubject(codigo: number, req?: AxiosRequestConfig): Promise<MutationResult> {
  return api.put(`/eval-col/areas/eliminar/${codigo}`, undefined, req)
}

interface UseDeleteAreaSubjectOptions {
  mutationConfig?: MutationConfig<typeof deleteAreaSubjectCola>
}

export function useDeleteAreaSubject({ mutationConfig }: UseDeleteAreaSubjectOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteAreaSubjectCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateAreaSubjectRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteAreaSubjectCola = encolable({
  kind: "establecimiento.deleteAreaSubject",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar área", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.areaSubject,
  send: deleteAreaSubject,
})
