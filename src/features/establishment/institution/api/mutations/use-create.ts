import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { create } from "@/features/establishment/institution/api/mutations/create"
import { conCupoReservado } from "@/lib/cupo-licencia"
import type { MutationConfig } from "@/lib/react-query"
import type { EstablishmentDetails } from "@/features/establishment/institution/api/types/establishment"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"

interface CreateEstablishmentInput {
  values: EstablishmentDetails
  /** Escudo. Con archivo, el alta va por `file-service` como multipart. */
  logo?: File | null
}

// `create` toma dos argumentos y `mutationFn` solo pasa uno: se envuelve para
// que las variables de la mutación sean un objeto, igual que en `useUpdate`.
function createEstablishmentMutation({ values, logo }: CreateEstablishmentInput, req?: AxiosRequestConfig) {
  return conCupoReservado(() => create(values, logo, req), req)
}

interface UseCreateOptions {
  mutationConfig?: MutationConfig<typeof createEstablishmentMutationCola>
}

export function useCreate({ mutationConfig }: UseCreateOptions = {}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createEstablishmentMutationCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: establishmentKeys.all })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createEstablishmentMutationCola = encolable({
  kind: "establecimiento.createEstablishmentMutation",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Create establishment mutation", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.all],
  send: createEstablishmentMutation,
})
