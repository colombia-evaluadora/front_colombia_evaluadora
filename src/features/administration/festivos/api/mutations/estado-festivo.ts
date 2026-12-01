import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { invalidarFestivos } from "@/features/administration/festivos/api/mutations/invalidar-festivos"
import type { Festivo, Resultado } from "@/features/administration/festivos/api/types"

// Se puede inactivar aunque esté en uso: deja de copiarse a los períodos por
// comenzar y los que ya comenzaron conservan su día inhábil.
async function setEstadoFestivo({ id, habilitado }: { id: number; habilitado: boolean }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<Festivo>>(`/festivos/${id}/estado`, {
    HABILITADO: habilitado,
  }, req)
  return row.resultado
}

export function useEstadoFestivo({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof setEstadoFestivoCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setEstadoFestivoCola,
    ...rest,
    onSuccess: (...args) => {
      invalidarFestivos(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setEstadoFestivoCola = encolable({
  kind: "festivos.setEstadoFestivo",
  entityKey: porId("festivos"),
  describe: () => ({ titulo: "Set estado festivo", detalle: "", ruta: "/app" }),
  invalidates: () => [["academic-periods"]],
  send: setEstadoFestivo,
})
