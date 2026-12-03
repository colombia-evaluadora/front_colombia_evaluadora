import { useMutation, useQueryClient } from "@tanstack/react-query"
import { invalidateListaValor } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { listaValorKeys } from "@/features/administration/listas-valor/api/query-keys"
import type {
  Categoria,
  Resultado,
} from "@/features/administration/listas-valor/api/types/lista-valor"

// Una lista inactiva no ofrece valores en los selectores; 409 si una lista hija activa depende de ella.
async function setEstadoCategoria({
  categoria,
  habilitada,
}: {
  categoria: string
  habilitada: boolean
}, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<Categoria>>(
    `/listas-valor/categorias/${encodeURIComponent(categoria)}/estado`,
    { HABILITADA: habilitada }, req)
  return row.resultado
}

export function useEstadoCategoria({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof setEstadoCategoriaCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setEstadoCategoriaCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setEstadoCategoriaCola = encolable({
  kind: "listas-valor.setEstadoCategoria",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Set estado categoria", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: setEstadoCategoria,
})
