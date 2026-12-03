import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type { CreateGradeGroupRequest } from "@/features/establishment/academic-period/api/types/grade-group"
import {
  extractWriteResultId,
  type WriteResultResponse,
} from "@/features/establishment/academic-period/api/utils/extract-write-result"
import { resolveMetodologiaId } from "@/features/establishment/academic-period/api/mutations/resolve-metodologia-id"
import { invalidateGradeGroupRelated, relatedKeys } from "./invalidate"

async function createGradeGroup(input: CreateGradeGroupRequest, req?: AxiosRequestConfig): Promise<{ id: number }> {
  const fkModeloPedagogico = await resolveMetodologiaId(input.metodologia)
  const raw = await api.post<WriteResultResponse>(`/eval-col/grados/${input.gradeId}/grupos`, {
    FK_GRADO: input.gradeId,
    NOMBRE: input.codigo,
    FK_MODELO_PEDAGOGICO: fkModeloPedagogico,
    CAPACIDAD: input.cupo,
    FK_FUNCIONARIO: input.directorId,
    // Pendiente en el backend (Regla 108).
    DICTA_TODAS: input.directorId != null && input.dictaTodas ? "S" : "N",
  }, req)
  return { id: extractWriteResultId(raw) }
}

interface UseCreateGradeGroupOptions {
  mutationConfig?: MutationConfig<typeof createGradeGroupCola>
}

export function useCreateGradeGroup({ mutationConfig }: UseCreateGradeGroupOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createGradeGroupCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateGradeGroupRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createGradeGroupCola = encolable({
  kind: "establecimiento.createGradeGroup",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Crear grupo", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.gradeGroup,
  send: createGradeGroup,
})
