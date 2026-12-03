import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { CreateStudyPlanItemRequest } from "@/features/establishment/academic-period/api/types/study-plan"
import {
  extractWriteResultId,
  type WriteResultResponse,
} from "@/features/establishment/academic-period/api/utils/extract-write-result"
import { invalidateStudyPlanRelated, relatedKeys } from "./invalidate"

async function createStudyPlanItem(
  input: CreateStudyPlanItemRequest
, req?: AxiosRequestConfig): Promise<{ id: number }> {
  const raw = await api.post<WriteResultResponse>(
    `/eval-col/grados/${input.gradeId}/plan-asignaturas`,
    {
      FK_ASIGNATURA: input.asignaturaId,
      NUMERO_HORA: input.intensidadHoraria,
      INFLUENCIA_AREA: input.influenciaArea,
      NUMERO_CREDITO: input.numeroCreditos,
      INFLUYE_DESEMPENO: input.influyeDesempeno,
      MATRICULA_OBLIGATORIA: input.matriculaObligatoria,
      APROBACION_OBLIGATORIA: input.aprobacionObligatoria,
      FK_FORMATO_CALIF: input.formatoCalificacion || null,
      FK_CRITERIO_NOTA: input.criterioNota || null,
    }, req
  )
  return { id: extractWriteResultId(raw) }
}

interface UseCreateStudyPlanItemOptions {
  mutationConfig?: MutationConfig<typeof createStudyPlanItemCola>
}

export function useCreateStudyPlanItem({ mutationConfig }: UseCreateStudyPlanItemOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createStudyPlanItemCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateStudyPlanRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createStudyPlanItemCola = encolable({
  kind: "establecimiento.createStudyPlanItem",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Agregar asignatura al plan de estudio", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.studyPlan,
  send: createStudyPlanItem,
})
