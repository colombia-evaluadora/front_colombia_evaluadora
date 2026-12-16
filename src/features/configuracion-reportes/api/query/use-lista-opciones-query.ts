import { useQuery } from "@tanstack/react-query"

import type { SelectOption } from "@/lib/catalog-options"

import { selectCategoryQueryOptions, type SelectCategoryRow } from "@/features/establishment/academic-period/api/query/fetch-select-category"

const toOpciones = (rows: SelectCategoryRow[]): SelectOption<string>[] => rows.map((row) => ({ value: row.valor, label: row.nombre }))

/** Valores de una lista (`LIBRO_NUEVO_CADA`, `REINICIO_NUMERACION`) por su `VALOR`, que es lo que el back compara y recibe. */
export function useListaOpcionesQuery(categoria: string) {
  return useQuery({ ...selectCategoryQueryOptions(categoria), select: toOpciones })
}
