import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"
import { ORIENTACIONES_RECIBIDAS_BASE } from "@/features/establishment/institution/api/query/use-orientaciones-recibidas"

/** Responder una orientación Enviada (informe, 2.3): queda Atendida y se avisa al territorial que la envió. */
export function responderOrientacion({ id, respuesta }: { id: number; respuesta: string }, req?: AxiosRequestConfig) {
  return evalCol.postRow<{ id: number }>(`${ORIENTACIONES_RECIBIDAS_BASE}/${id}/responder`, {
    RESPUESTA: respuesta,
  }, req)
}

export function useResponderOrientacion({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof responderOrientacionCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: responderOrientacionCola,
    ...rest,
    onSuccess: (...args) => {
      // Lista, contador de la pestaña y detalle cuelgan del mismo prefijo.
      queryClient.invalidateQueries({ queryKey: establishmentKeys.orientaciones.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const responderOrientacionCola = encolable({
  kind: "establecimiento.responderOrientacion",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Responder orientación", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.orientaciones.all],
  send: responderOrientacion,
})
