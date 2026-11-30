import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { Enrollment } from "@/features/coverage/enrollments/api/types/enrollment"

export interface UpdateEnrollmentResult {
  status: "ok" | "error"
  message: string
}

function updateEnrollment(enrollment: Enrollment, req?: AxiosRequestConfig): Promise<UpdateEnrollmentResult> {
  const { id, ...changes } = enrollment
  return api.put(`/coverage/enrollments/${id}`, changes, req)
}

interface UseUpdateEnrollmentOptions {
  mutationConfig?: MutationConfig<typeof updateEnrollmentCola>
}

export function useUpdateEnrollment({ mutationConfig }: UseUpdateEnrollmentOptions = {}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateEnrollmentCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["enrollments"] })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateEnrollmentCola = encolable({
  kind: "cobertura.updateEnrollment",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Update enrollment", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [["enrollments"]],
  send: updateEnrollment,
})
