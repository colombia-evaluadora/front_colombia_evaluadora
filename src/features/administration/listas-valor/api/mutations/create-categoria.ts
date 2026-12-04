import { useMutation, useQueryClient } from "@tanstack/react-query"
import { invalidateListaValor } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { listaValorKeys } from "@/features/administration/listas-valor/api/query-keys"
import type {
  Categoria,
  ListaValor,
  Resultado,
  ValorDraft,
} from "@/features/administration/listas-valor/api/types/lista-valor"

interface CreateCategoriaVariables {
  categoria: string
  /** null = el back lo deriva del código. */
  nombre: string | null
  descripcion: string | null
  fuenteCodigoOficial: string | null
  /** Código de la lista padre: cada valor debe llevar un `padre` de esa lista. */
  padre: string | null
  ordinal: boolean
  valores: ValorDraft[]
}

// `VALORES` viaja como string JSON: así lo liga el ParamBinder (colección Postman, paso 2).
async function createCategoria({
  categoria,
  nombre,
  descripcion,
  fuenteCodigoOficial,
  padre,
  ordinal,
  valores,
}: CreateCategoriaVariables, req?: AxiosRequestConfig) {
  const row = await evalCol.postRow<Resultado<Categoria & { valores: ListaValor[] }>>(
    "/listas-valor/categorias",
    {
      CATEGORIA: categoria,
      NOMBRE: nombre,
      DESCRIPCION: descripcion,
      FUENTE: fuenteCodigoOficial,
      PADRE: padre,
      ORDINAL: ordinal,
      VALORES: JSON.stringify(valores),
    }, req)
  return row.resultado
}

export function useCreateCategoria({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof createCategoriaCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: createCategoriaCola,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: listaValorKeys.all })
      invalidateListaValor(queryClient)
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createCategoriaCola = encolable({
  kind: "listas-valor.createCategoria",
  entityKey: porId("listas-valor"),
  describe: () => ({ titulo: "Create categoria", detalle: "", ruta: "/app" }),
  invalidates: () => [listaValorKeys.all],
  send: createCategoria,
})
