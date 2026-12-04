import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"

import type { AcademicPeriodFormValues } from "@/features/establishment/academic-period/api/schema"
import type { MutationResult } from "@/features/establishment/academic-period/api/types/academic-period"
import { toCreateAcademicPeriodRequest } from "@/features/establishment/academic-period/api/mutations/create-academic-period"
import { invalidateAcademicPeriodRelated, relatedKeys } from "./invalidate"

interface UpdateAcademicPeriodInput {
  id: number
  values: AcademicPeriodFormValues
}

function updateAcademicPeriod({
  id,
  values,
}: UpdateAcademicPeriodInput, req?: AxiosRequestConfig): Promise<MutationResult> {
  // PUT, no PATCH: el SSO no soporta PATCH a nivel de plataforma.
  const payload = toCreateAcademicPeriodRequest(values)
  return api.put<MutationResult>(`/eval-col/periodos-academicos/editar/${id}`, payload, req)
}

interface UseUpdateAcademicPeriodOptions {
  mutationConfig?: MutationConfig<typeof updateAcademicPeriodCola>
}

export function useUpdateAcademicPeriod({ mutationConfig }: UseUpdateAcademicPeriodOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateAcademicPeriodCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateAcademicPeriodRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateAcademicPeriodCola = encolable({
  kind: "establecimiento.updateAcademicPeriod",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Modificar período académico", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.academicPeriod,
  send: updateAcademicPeriod,
})
