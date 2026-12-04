import { useQuery } from "@tanstack/react-query"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"

/**
 * Opciones de una lista de TLISTA_VALOR por su CATEGORIA: `value` es el VALOR (el código que
 * guarda y filtra el back) y `label` el nombre que mantiene el Superadministrador.
 */
export function useListaValores(categoria: string) {
  return useQuery({
    ...selectCategoryQueryOptions(categoria),
    select: (rows) => rows.map((r) => ({ value: r.valor, label: r.nombre })),
  })
}
