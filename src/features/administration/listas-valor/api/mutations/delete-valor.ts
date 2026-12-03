import { useMutation, useQueryClient } from "@tanstack/react-query"
import { invalidateListaValor } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { listaValorKeys } from "@/features/administration/listas-valor/api/query-keys"

// Baja lógica; 409 si el valor está en uso o tiene hijos activos.
function deleteValor({ id }: { id: number }, req?: AxiosRequestConfig) {
  return evalCol.put(`/listas-valor/${id}/eliminar`, undefined, req)
}

export function useDeleteValor({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteValorCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteValorCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteValorCola = encolable({
  kind: "listas-valor.deleteValor",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Delete valor", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: deleteValor,
})
