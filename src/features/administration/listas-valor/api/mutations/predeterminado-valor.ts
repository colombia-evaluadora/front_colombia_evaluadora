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

// Un solo predeterminado por lista: marcar uno desmarca el anterior (en el back).
async function setPredeterminado({ id, predeterminado }: { id: number; predeterminado: boolean }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<ListaValor>>(`/listas-valor/${id}/predeterminado`, {
    PREDETERMINADO: predeterminado,
  }, req)
  return row.resultado
}

export function usePredeterminadoValor({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof setPredeterminadoCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setPredeterminadoCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setPredeterminadoCola = encolable({
  kind: "listas-valor.setPredeterminado",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Set predeterminado", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: setPredeterminado,
})
