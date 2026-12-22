import { useQueries } from "@tanstack/react-query"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { TIC_LISTS } from "@/features/establishment/campuses/lib/tic"

/** Código interno (`valor`) de cada opción de las listas TIC, para los pases del C600. */
export function useTicCodes() {
  const results = useQueries({
    queries: Object.values(TIC_LISTS).map((c) => selectCategoryQueryOptions(c)),
  })
  const codes = new Map<number, string>()
  for (const r of results) for (const row of r.data ?? []) codes.set(row.pk_lista_valor, row.valor)
  return { codes, loaded: results.every((r) => r.isSuccess) }
}
