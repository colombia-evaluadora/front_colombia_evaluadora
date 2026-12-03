import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"
import { invalidateSubjectRelated } from "./invalidate"

export interface UpdateSubjectInput {
  subjectId: number
  areaId: number
  areaGeneralId: number
  nombreInterno: string
  abreviacion: string
  ordenReportes: number
  color?: string
  enfasisId?: number
}

// `PUT /areas/asignaturas/:SUBJECT_ID` (`fn_subject_actualizar`): "Modificar del
// catálogo" (Sección 5.3, Reglas 62 y 67). `FK_AREA` la cambia de área dentro del período.
async function updateSubject(input: UpdateSubjectInput) {
  return api.put(`/eval-col/areas/asignaturas/${input.subjectId}`, {
    FK_AREA_ASIGNATURA: input.areaGeneralId,
    NOMBRE_INTERNO: input.nombreInterno,
    ABREVIACION: input.abreviacion,
    ORDEN_REPORTES: input.ordenReportes,
    COLOR: input.color,
    FK_ENFASIS: input.enfasisId,
    FK_AREA: input.areaId,
  })
}

export function useUpdateSubject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateSubject,
    onSuccess: async () => {
      // El catálogo es uno por período: el cambio se ve en todos los planes.
      await invalidateSubjectRelated(queryClient)
      await queryClient.invalidateQueries({ queryKey: academicPeriodKeys.studyPlans.all })
    },
  })
}
