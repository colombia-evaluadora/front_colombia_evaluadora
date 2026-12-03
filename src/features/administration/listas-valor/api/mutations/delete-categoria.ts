import { useMutation, useQueryClient } from "@tanstack/react-query"
import { invalidateListaValor } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { listaValorKeys } from "@/features/administration/listas-valor/api/query-keys"

// Baja lógica de todos sus valores; 409 si alguno está en uso o tiene hijos activos.
function deleteCategoria({ categoria }: { categoria: string }, req?: AxiosRequestConfig) {
  return evalCol.put(`/listas-valor/categorias/${encodeURIComponent(categoria)}/eliminar`, undefined, req)
}

export function useDeleteCategoria({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof deleteCategoriaCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: deleteCategoriaCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteCategoriaCola = encolable({
  kind: "listas-valor.deleteCategoria",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Delete categoria", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: deleteCategoria,
})
