import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import type {
  MutationResult,
  UpdateGradeGroupRequest,
} from "@/features/establishment/academic-period/api/types/grade-group"
import { resolveMetodologiaId } from "@/features/establishment/academic-period/api/mutations/resolve-metodologia-id"
import { invalidateGradeGroupRelated, relatedKeys } from "./invalidate"

interface UpdateGradeGroupInput {
  id: number
  values: UpdateGradeGroupRequest
}

async function updateGradeGroup({
  id,
  values,
}: UpdateGradeGroupInput, req?: AxiosRequestConfig): Promise<MutationResult> {
  const fkModeloPedagogico = await resolveMetodologiaId(values.metodologia)
  return api.put<MutationResult>(`/eval-col/grupos/${id}`, {
    NOMBRE: values.codigo,
    FK_MODELO_PEDAGOGICO: fkModeloPedagogico,
    CAPACIDAD: values.cupo,
    FK_FUNCIONARIO: values.directorId,
    // Pendiente en el backend (Regla 108).
    DICTA_TODAS: values.directorId != null && values.dictaTodas ? "S" : "N",
  }, req)
}

interface UseUpdateGradeGroupOptions {
  mutationConfig?: MutationConfig<typeof updateGradeGroupCola>
}

export function useUpdateGradeGroup({ mutationConfig }: UseUpdateGradeGroupOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateGradeGroupCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      invalidateGradeGroupRelated(queryClient)
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateGradeGroupCola = encolable({
  kind: "establecimiento.updateGradeGroup",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Modificar grupo", detalle: "", ruta: "/app/establecimiento-educativo/periodos" }),
  invalidates: () => relatedKeys.gradeGroup,
  send: updateGradeGroup,
})
