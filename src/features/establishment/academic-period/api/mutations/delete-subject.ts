import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidateSubjectRelated } from "./invalidate"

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

/** Bajas en paralelo sin cortar en la primera que falle; mismo orden de entrada. */
function deleteSubjects(subjectIds: (number | undefined)[], _req?: AxiosRequestConfig): Promise<PromiseSettledResult<void>[]> {
  return Promise.allSettled(
    subjectIds.map((id) => (id != null ? deleteSubject(id) : Promise.reject())),
  )
}

interface UseDeleteSubjectsOptions {
  mutationConfig?: MutationConfig<typeof deleteSubjectsCola>
}

export function useDeleteSubjects({ mutationConfig }: UseDeleteSubjectsOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteSubjectsCola,
    ...mutationConfig,
    onSuccess: (results, ...rest) => {
      // Una sola invalidación, y solo si se borró al menos una.
      if (results.some((r) => r.status === "fulfilled")) invalidateSubjectRelated(queryClient)
      mutationConfig?.onSuccess?.(results, ...rest)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteSubjectCola = encolable({
  kind: "establecimiento.deleteSubject",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete subject", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: deleteSubject,
})

const deleteSubjectsCola = encolable({
  kind: "establecimiento.deleteSubjects",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete subjects", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: deleteSubjects,
})
