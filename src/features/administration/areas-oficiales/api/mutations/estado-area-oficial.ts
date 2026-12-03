import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { invalidarAreasOficiales } from "@/features/administration/areas-oficiales/api/mutations/invalidar-areas-oficiales"
import type {
  AreaOficial,
  Resultado,
} from "@/features/administration/areas-oficiales/api/types/area-oficial"

// Se puede inactivar aunque esté en uso: deja de ofrecerse para asociaciones
// nuevas y lo ya asociado la conserva.
async function setEstadoAreaOficial({ id, habilitada }: { id: number; habilitada: boolean }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<AreaOficial>>(`/areas-oficiales/${id}/estado`, {
    HABILITADA: habilitada,
  }, req)
  return row.resultado
}

export function useEstadoAreaOficial({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof setEstadoAreaOficialCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setEstadoAreaOficialCola,
    ...rest,
    onSuccess: (...args) => {
      invalidarAreasOficiales(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setEstadoAreaOficialCola = encolable({
  kind: "areas-oficiales.setEstadoAreaOficial",
  entityKey: porId("areas-oficiales"),
  describe: () => ({ titulo: "Set estado area oficial", detalle: "", ruta: "/app" }),
  invalidates: () => [["academic-periods"]],
  send: setEstadoAreaOficial,
})
