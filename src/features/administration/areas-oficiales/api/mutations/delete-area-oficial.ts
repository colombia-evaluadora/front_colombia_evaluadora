import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { invalidarAreasOficiales } from "@/features/administration/areas-oficiales/api/mutations/invalidar-areas-oficiales"

// Baja lógica del área y de sus asignaturas de catálogo; 409 (23503) si algún
// Plan de Estudio o Referente la usa (la pantalla ya esconde la acción).
function deleteAreaOficial({ id }: { id: number }, req?: AxiosRequestConfig) {
  return evalCol.put(`/areas-oficiales/${id}/eliminar`, undefined, req)
}

export function useDeleteAreaOficial({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteAreaOficialCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteAreaOficialCola,
    ...rest,
    onSuccess: (...args) => {
      invalidarAreasOficiales(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteAreaOficialCola = encolable({
  kind: "areas-oficiales.deleteAreaOficial",
  entityKey: porId("areas-oficiales"),
  describe: () => ({ titulo: "Delete area oficial", detalle: "", ruta: "/app" }),
  invalidates: () => [["academic-periods"]],
  send: deleteAreaOficial,
})
