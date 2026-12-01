import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidateSubjectRelated } from "./invalidate"

interface UpdateSubjectInput {
  subjectId: number
  areaGeneralId?: number
  nombreInterno?: string
  abreviacion?: string
  ordenReportes?: number
  color?: string
  enfasisId?: number
  /** Solo para invalidar el detalle de asignaturas del periodo; no viaja en el body. */
  academicPeriodId?: number
}

async function updateSubject(input: UpdateSubjectInput, req?: AxiosRequestConfig): Promise<void> {
  await api.put(`/eval-col/areas/asignaturas/${input.subjectId}`, {
    FK_AREA_ASIGNATURA: input.areaGeneralId,
    NOMBRE_INTERNO: input.nombreInterno,
    ABREVIACION: input.abreviacion,
    ORDEN_REPORTES: input.ordenReportes,
    COLOR: input.color,
    FK_ENFASIS: input.enfasisId,
  }, req)
}

interface UseUpdateSubjectOptions {
  mutationConfig?: MutationConfig<typeof updateSubjectCola>
}

export function useUpdateSubject({ mutationConfig }: UseUpdateSubjectOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateSubjectCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateSubjectRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateSubjectCola = encolable({
  kind: "establecimiento.updateSubject",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Update subject", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: updateSubject,
})
