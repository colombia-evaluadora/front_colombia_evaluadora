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

// Inactivo = deja de salir en los selectores y de ser predeterminado; sigue en los registros
// que ya lo tienen. 409 si tiene hijos activos; los valores del sistema no se inactivan.
async function setEstadoValor({ id, habilitado }: { id: number; habilitado: boolean }, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<ListaValor>>(`/listas-valor/${id}/estado`, {
    HABILITADO: habilitado,
  }, req)
  return row.resultado
}

export function useEstadoValor({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof setEstadoValorCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setEstadoValorCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setEstadoValorCola = encolable({
  kind: "listas-valor.setEstadoValor",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Set estado valor", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: setEstadoValor,
})
