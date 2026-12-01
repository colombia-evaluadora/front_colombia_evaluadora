import { useMutation, useQueryClient } from "@tanstack/react-query"
import { invalidateListaValor } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { listaValorKeys } from "@/features/administration/listas-valor/api/query-keys"
import type {
  ListaValor,
  Resultado,
} from "@/features/administration/listas-valor/api/types/lista-valor"

// `ORDEN` lleva TODOS los pk de la lista en el orden nuevo, como string JSON (400 si falta alguno).
async function ordenarValores({ categoria, orden }: { categoria: string; orden: number[] }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<ListaValor[]>>(
    `/listas-valor/categorias/${encodeURIComponent(categoria)}/orden`,
    { ORDEN: JSON.stringify(orden) }, req)
  return row.resultado
}

export function useOrdenarValores({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof ordenarValoresCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: ordenarValoresCola,
    ...rest,
    onSuccess: (...args) => {
      const [valores, { categoria }] = args
      queryClient.setQueryData(listaValorKeys.valores(categoria), valores)
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const ordenarValoresCola = encolable({
  kind: "listas-valor.ordenarValores",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Ordenar valores", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: ordenarValores,
})
