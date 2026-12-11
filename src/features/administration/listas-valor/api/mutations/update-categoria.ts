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

interface UpdateCategoriaVariables {
  categoria: string
  nombre: string
  descripcion: string | null
  /** null = quitarla (va como ""). */
  fuenteCodigoOficial: string | null
  padre: string | null
  ordinal: boolean
}

// El código no se edita. DESCRIPCION y PADRE se reemplazan (null = quitar), así que siempre van.
async function updateCategoria({
  categoria,
  nombre,
  descripcion,
  fuenteCodigoOficial,
  padre,
  ordinal,
}: UpdateCategoriaVariables, req?: AxiosRequestConfig) {
  const row = await evalCol.putRow<Resultado<Categoria>>(
    `/listas-valor/categorias/${encodeURIComponent(categoria)}`,
    {
      NOMBRE: nombre,
      DESCRIPCION: descripcion,
      FUENTE: fuenteCodigoOficial ?? "",
      PADRE: padre,
      ORDINAL: ordinal,
    }, req)
  return row.resultado
}

export function useUpdateCategoria({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof updateCategoriaCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: updateCategoriaCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateCategoriaCola = encolable({
  kind: "listas-valor.updateCategoria",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Update categoria", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: updateCategoria,
})
