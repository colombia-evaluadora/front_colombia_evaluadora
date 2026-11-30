import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { configuracionKeys } from "@/features/gestion-estudiantil/configuracion/api/query-keys"
import { BASE_CONFIGURACION } from "@/features/gestion-estudiantil/configuracion/api/query/use-configuracion-query"
import type { GuardarNivelesInput } from "@/features/gestion-estudiantil/configuracion/api/types"

/** `PUT /configuracion/niveles-convivencia`: los dos umbrales o ninguno (los dos vacíos quitan el nivel). */
const guardarNiveles = (body: GuardarNivelesInput, req?: AxiosRequestConfig) =>
  evalCol.putRow<{ id: number }>(`${BASE_CONFIGURACION}/niveles-convivencia`, body, req)

export function useGuardarNiveles({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarNivelesCola> } = {}) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarNivelesCola,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: configuracionKeys.all })
      onSuccess?.(...args)
      avisarSiEncolado(args[0])
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const guardarNivelesCola = encolable({
  kind: "configuracion.guardarNiveles",
  entityKey: porId("configuracion"),
  describe: () => ({ titulo: "Guardar niveles", detalle: "", ruta: "/app/gestion-estudiantil/configuracion" }),
  invalidates: () => [configuracionKeys.all],
  send: guardarNiveles,
})
