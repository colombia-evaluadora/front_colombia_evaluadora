import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type {
  CreateAreaSubjectRequest,
  AreaSubject,
} from "@/features/establishment/academic-period/api/types/area-subject"
import {
  extractWriteResultId,
  type WriteResultResponse,
} from "../utils/extract-write-result"
import { toAsignaturasPayload } from "../utils/to-asignaturas-payload"
import { invalidateAreaSubjectRelated, relatedKeys } from "./invalidate"

async function createAreaSubject(
  input: CreateAreaSubjectRequest
, req?: AxiosRequestConfig): Promise<AreaSubject> {
  const academicPeriodId = input.academicPeriodId ?? 0

  const areaRaw: WriteResultResponse = await api.post("/eval-col/areas", {
    FK_PERIODO: academicPeriodId,
    FK_AREA_ASIGNATURA: Number(input.areaGeneral),
    NOMBRE_INTERNO: input.nombreInterno,
    ABREVIACION: input.abreviacion,
    ORDEN_REPORTES: input.ordenReportes,
    ...(input.color ? { COLOR: input.color } : {}),
  }, req)
  const areaId = extractWriteResultId(areaRaw)

  if (input.subjects.length > 0) {
    await api.put(`/eval-col/areas/${areaId}/asignaturas`, {
      // JSONB espera STRING, no array anidado (mismo caso que SCALES/OBLIGATORIAS).
      ASIGNATURAS: JSON.stringify(toAsignaturasPayload(input.subjects)),
    }, req)
  }

  return {
    codigo: areaId,
    areaGeneral: input.areaGeneral,
    nombreInterno: input.nombreInterno,
    abreviacion: input.abreviacion,
    ordenReportes: input.ordenReportes,
    subjects: input.subjects,
  }
}

interface UseCreateAreaSubjectOptions {
  mutationConfig?: MutationConfig<typeof createAreaSubjectCola>
}

export function useCreateAreaSubject({ mutationConfig }: UseCreateAreaSubjectOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createAreaSubjectCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateAreaSubjectRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createAreaSubjectCola = encolable({
  kind: "establecimiento.createAreaSubject",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Crear área y asignaturas", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.areaSubject,
  send: createAreaSubject,
})
