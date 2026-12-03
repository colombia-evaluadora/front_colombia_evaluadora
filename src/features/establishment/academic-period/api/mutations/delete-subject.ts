import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidateSubjectRelated, relatedKeys } from "./invalidate"

// Baja definitiva; falla si la asignatura sigue en uso.
function deleteSubject(subjectId: number, req?: AxiosRequestConfig): Promise<void> {
  return api.put(`/eval-col/areas/asignaturas/eliminar/${subjectId}`, undefined, req)
}

interface UseDeleteSubjectOptions {
  mutationConfig?: MutationConfig<typeof deleteSubjectCola>
}

export function useDeleteSubject({ mutationConfig }: UseDeleteSubjectOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteSubjectCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateSubjectRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}

// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteSubjectCola = encolable({
  kind: "establecimiento.deleteSubject",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Eliminar asignatura", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.subject,
  send: deleteSubject,
})
