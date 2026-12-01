import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { relacionesAlumnoGrupoKeys } from "@/features/administration/relaciones-alumno-grupo/api/query-keys"

// Solo quita la advertencia del Cupo. PUT: query-service no admite DELETE.
function deleteRelacion({ pkRelacion }: { pkRelacion: number }, req?: AxiosRequestConfig) {
  return evalCol.put(`/relaciones-alumno-grupo/${pkRelacion}/eliminar`, undefined, req)
}

export function useDeleteRelacion({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteRelacionCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteRelacionCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: relacionesAlumnoGrupoKeys.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteRelacionCola = encolable({
  kind: "relaciones-alumno-grupo.deleteRelacion",
  entityKey: porId("relaciones-alumno-grupo"),
  describe: () => ({ titulo: "Delete relacion", detalle: "", ruta: "/app" }),
  invalidates: () => [relacionesAlumnoGrupoKeys.all],
  send: deleteRelacion,
})
