import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"

export interface DeleteEnrollmentResult {
  status: "ok" | "error"
  message: string
}

function deleteEnrollment(id: string, req?: AxiosRequestConfig): Promise<DeleteEnrollmentResult> {
  return api.delete(`/coverage/enrollments/${id}`, req)
}

interface UseDeleteEnrollmentOptions {
  mutationConfig?: MutationConfig<typeof deleteEnrollmentCola>
}

export function useDeleteEnrollment({ mutationConfig }: UseDeleteEnrollmentOptions = {}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteEnrollmentCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["enrollments"] })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteEnrollmentCola = encolable({
  kind: "cobertura.deleteEnrollment",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Delete enrollment", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [["enrollments"]],
  send: deleteEnrollment,
})
