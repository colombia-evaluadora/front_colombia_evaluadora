import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type {
  MutationResult,
  UpdateStudyPlanItemRequest,
} from "@/features/establishment/academic-period/api/types/study-plan"
import { invalidateStudyPlanRelated, relatedKeys } from "./invalidate"
interface UpdateStudyPlanItemInput {
  codigo: number
  gradeId: number
  values: UpdateStudyPlanItemRequest
}

async function updateStudyPlanItem({
  codigo,
  values,
}: UpdateStudyPlanItemInput, req?: AxiosRequestConfig): Promise<MutationResult> {
  return api.put(`/eval-col/plan-asignaturas/${codigo}`, {
    FK_ASIGNATURA: values.asignaturaId,
    NUMERO_HORA: values.intensidadHoraria,
    INFLUENCIA_AREA: values.influenciaArea,
    NUMERO_CREDITO: values.numeroCreditos,
    INFLUYE_DESEMPENO: values.influyeDesempeno,
    MATRICULA_OBLIGATORIA: values.matriculaObligatoria,
    APROBACION_OBLIGATORIA: values.aprobacionObligatoria,
    FK_FORMATO_CALIF: values.formatoCalificacion || null,
    FK_CRITERIO_NOTA: values.criterioNota || null,
  }, req)
}

interface UseUpdateStudyPlanItemOptions {
  mutationConfig?: MutationConfig<typeof updateStudyPlanItemCola>
}

export function useUpdateStudyPlanItem({ mutationConfig }: UseUpdateStudyPlanItemOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateStudyPlanItemCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateStudyPlanRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateStudyPlanItemCola = encolable({
  kind: "establecimiento.updateStudyPlanItem",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Modificar asignatura del plan de estudio", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.studyPlan,
  send: updateStudyPlanItem,
})
