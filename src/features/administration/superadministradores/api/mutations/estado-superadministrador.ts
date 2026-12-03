import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { superadministradorKeys } from "@/features/administration/superadministradores/api/query-keys"
import type {
  Resultado,
  Superadministrador,
} from "@/features/administration/superadministradores/api/types/superadministrador"

// Inactivo pierde el acceso y se cierran sus sesiones. 400 si es uno mismo;
// 409 si es el único Superadministrador activo (Regla 9).
async function setEstadoSuperadministrador({ id, activo }: { id: number; activo: boolean }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<Superadministrador>>(
    `/superadministradores/${id}/estado`,
    { ACTIVO: activo }, req)
  return row.resultado
}

export function useEstadoSuperadministrador({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof setEstadoSuperadministradorCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setEstadoSuperadministradorCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: superadministradorKeys.lista })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setEstadoSuperadministradorCola = encolable({
  kind: "superadministradores.setEstadoSuperadministrador",
  entityKey: porId("superadministradores"),
  describe: () => ({ titulo: "Set estado superadministrador", detalle: "", ruta: "/app" }),
  invalidates: () => [superadministradorKeys.lista],
  send: setEstadoSuperadministrador,
})
