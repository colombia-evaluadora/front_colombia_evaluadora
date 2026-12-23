import { useQueries } from "@tanstack/react-query"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"

/** Nombre y código interno de los valores de varias listas (TLISTA_VALOR), por `pk_lista_valor`. */
export function useListValueNames(categorias: readonly string[]) {
  const results = useQueries({ queries: categorias.map((c) => selectCategoryQueryOptions(c)) })
  const byId = new Map<number, { nombre: string; valor: string }>()
  for (const r of results) for (const row of r.data ?? []) byId.set(row.pk_lista_valor, { nombre: row.nombre, valor: row.valor })
  const nombre = (id: number | null) => (id == null ? "" : (byId.get(id)?.nombre ?? ""))
  return {
    nombre,
    /** Los nombres de una lista de casillas, en el orden guardado. */
    nombres: (ids: number[]) => ids.map(nombre).filter(Boolean).join(", "),
    codigo: (id: number) => byId.get(id)?.valor,
  }
}
