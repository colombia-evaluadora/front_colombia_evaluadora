import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { criterioPrioridadKeys } from "@/features/administration/criterios-prioridad/api/query-keys"

// Baja lógica; 409 (23503) si está en uso (la pantalla ya esconde la acción).
function deleteCriterio({ id }: { id: number }, req?: AxiosRequestConfig) {
  return evalCol.put(`/criterios-prioridad/${id}/eliminar`, undefined, req)
}

export function useDeleteCriterioPrioridad({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteCriterioCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteCriterioCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: criterioPrioridadKeys.lista })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteCriterioCola = encolable({
  kind: "criterios-prioridad.deleteCriterio",
  entityKey: porId("criterios-prioridad"),
  describe: () => ({ titulo: "Delete criterio", detalle: "", ruta: "/app" }),
  invalidates: () => [criterioPrioridadKeys.lista],
  send: deleteCriterio,
})
