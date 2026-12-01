import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { criterioPrioridadKeys } from "@/features/administration/criterios-prioridad/api/query-keys"
import type {
  CriterioPrioridad,
  Resultado,
} from "@/features/administration/criterios-prioridad/api/types/criterio-prioridad"

// También en uso: desactivado deja de ofrecerse para configuraciones de admisión
// nuevas; los períodos que ya lo usan no cambian. Activar revalida campo y regla.
async function setEstadoCriterio({ id, habilitado }: { id: number; habilitado: boolean }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<CriterioPrioridad>>(
    `/criterios-prioridad/${id}/estado`,
    {
      HABILITADO: habilitado,
    }, req)
  return row.resultado
}

export function useEstadoCriterioPrioridad({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof setEstadoCriterioCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setEstadoCriterioCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: criterioPrioridadKeys.lista })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setEstadoCriterioCola = encolable({
  kind: "criterios-prioridad.setEstadoCriterio",
  entityKey: porId("criterios-prioridad"),
  describe: () => ({ titulo: "Set estado criterio", detalle: "", ruta: "/app" }),
  invalidates: () => [criterioPrioridadKeys.lista],
  send: setEstadoCriterio,
})
