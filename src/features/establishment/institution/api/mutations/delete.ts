import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { apiPath } from "@/lib/api-routes"
import type { MutationConfig } from "@/lib/react-query"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"

export interface DeleteEstablishmentResult {
  status: "ok" | "error"
  message: string
}

// PUT: es borrado lógico (`fn_est_soft_delete`).
function deleteEstablishment(id: number, req?: AxiosRequestConfig): Promise<DeleteEstablishmentResult> {
  const url = apiPath(`/establishments/${id}`, `/establecimientos/${id}`)
  return env.ENABLE_API_MOCKING ? api.delete(url, req) : api.put(url, undefined, req)
}

interface UseDeleteOptions {
  mutationConfig?: MutationConfig<typeof deleteEstablishmentCola>
}

export function useDelete({
  mutationConfig,
}: UseDeleteOptions = {}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteEstablishmentCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: establishmentKeys.all })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}

// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteEstablishmentCola = encolable({
  kind: "establecimiento.deleteEstablishment",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Delete establishment", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.all],
  send: deleteEstablishment,
})
