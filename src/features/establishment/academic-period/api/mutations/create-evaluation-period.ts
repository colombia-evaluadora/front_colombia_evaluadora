import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"

import type { EvaluationPeriodFormValues } from "../schema"
import type { CreateEvaluationPeriodRequest } from "../types/evaluation-period"
import {
  extractWriteResultId,
  type WriteResultResponse,
} from "../utils/extract-write-result"
import { invalidateEvaluationPeriodRelated, relatedKeys } from "./invalidate"

interface CreateEvaluationPeriodInput extends EvaluationPeriodFormValues {
  academicPeriodId?: number
}

export function toCreateEvaluationPeriodRequest(
  values: CreateEvaluationPeriodInput
): CreateEvaluationPeriodRequest {
  // Body plano de `fn_periodo_eval_crear`; el usuario sale del contexto.
  return {
    FK_PERIODO: values.academicPeriodId ?? 0,
    // La abreviación hace de código (Sección 5.1).
    CODIGO: values.abreviacion,
    NOMBRE: values.nombre,
    ABREVIACION: values.abreviacion,
    FECHA_INICIO: values.startDate,
    FECHA_FIN: values.endDate,
    PORCENTAJE: values.peso,
  }
}

// Devuelve `{rows: [{fn_periodo_eval_crear: <id>}]}`.
async function createEvaluationPeriod(
  input: CreateEvaluationPeriodInput
, req?: AxiosRequestConfig): Promise<number> {
  const raw: WriteResultResponse = await api.post(
    "/eval-col/periodo-evaluacion",
    toCreateEvaluationPeriodRequest(input), req)
  return extractWriteResultId(raw)
}

interface UseCreateEvaluationPeriodOptions {
  mutationConfig?: MutationConfig<typeof createEvaluationPeriodCola>
}

export function useCreateEvaluationPeriod({
  mutationConfig,
}: UseCreateEvaluationPeriodOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createEvaluationPeriodCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateEvaluationPeriodRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createEvaluationPeriodCola = encolable({
  kind: "establecimiento.createEvaluationPeriod",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Crear período de evaluación", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.evaluationPeriod,
  send: createEvaluationPeriod,
})
