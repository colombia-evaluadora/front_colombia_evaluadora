import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidateCampuses } from "@/features/establishment/campuses/api/mutations/invalidate-campuses"
import type { CampusStatus } from "@/features/establishment/campuses/api/types/campus"

export interface ChangeCampusStatusInput {
  campusId: number
  status: CampusStatus
}

/** `PUT /establecimientos/sedes/:ID/estado`. Con períodos en Inscripciones o Abiertos responde 409 con la lista. */
export async function changeCampusStatus({ campusId, status }: ChangeCampusStatusInput, req?: AxiosRequestConfig): Promise<void> {
  await evalCol.put(`/establecimientos/sedes/${campusId}/estado`, { status }, req)
}

export function useChangeCampusStatus({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof changeCampusStatusCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: changeCampusStatusCola,
    ...rest,
    onSuccess: (...args) => {
      invalidateCampuses(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const changeCampusStatusCola = encolable({
  kind: "establecimiento.changeCampusStatus",
  entityKey: porId("establecimiento"),
  describe: () => ({ titulo: "Change campus status", detalle: "", ruta: "/app/establecimiento-educativo" }),
  invalidates: () => [["academic-periods"]],
  send: changeCampusStatus,
})
