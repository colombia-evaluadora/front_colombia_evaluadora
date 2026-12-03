import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import type { MutationConfig } from "@/lib/react-query"

import { updateEstablishment } from "@/features/establishment/institution/api/mutations/create"
import type { EstablishmentDetails } from "@/features/establishment/institution/api/types/establishment"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"

interface UpdateEstablishmentInput {
  establishmentId: number
  values: EstablishmentDetails
  /** Escudo nuevo. Ausente = se conserva el que ya tenía. */
  logo?: File | null
}

function updateEstablishmentMutation({
  establishmentId,
  values,
  logo,
}: UpdateEstablishmentInput, req?: AxiosRequestConfig) {
  return updateEstablishment(establishmentId, values, logo, req)
}

interface UseUpdateOptions {
  mutationConfig?: MutationConfig<typeof updateEstablishmentMutationCola>
}

export function useUpdate({
  mutationConfig,
}: UseUpdateOptions = {}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateEstablishmentMutationCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: establishmentKeys.all })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}

// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateEstablishmentMutationCola = encolable({
  kind: "establecimiento.updateEstablishmentMutation",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Update establishment mutation", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [establishmentKeys.all],
  send: updateEstablishmentMutation,
})
