import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { invalidarFestivos } from "@/features/administration/festivos/api/mutations/invalidar-festivos"

// 409 (23503) si un período que ya comenzó lo usa (la pantalla ya esconde la acción).
function deleteFestivo({ id }: { id: number }, req?: AxiosRequestConfig) {
  return evalCol.put(`/festivos/${id}/eliminar`, undefined, req)
}

export function useDeleteFestivo({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteFestivoCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteFestivoCola,
    ...rest,
    onSuccess: (...args) => {
      invalidarFestivos(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteFestivoCola = encolable({
  kind: "festivos.deleteFestivo",
  entityKey: porId("festivos"),
  describe: () => ({ titulo: "Delete festivo", detalle: "", ruta: "/app" }),
  invalidates: () => [["academic-periods"]],
  send: deleteFestivo,
})
