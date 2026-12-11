import { useQuery } from "@tanstack/react-query"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"

export interface OpcionLista {
  /** TLISTA_VALOR.VALOR: el módulo guarda y decide por código. */
  value: string
  label: string
}

/**
 * Una lista de valores del módulo (`GET /eval-col/select/:CATEGORIA`) por código, con su etiqueta. Mientras carga,
 * `etiqueta` devuelve el código tal cual para no dejar celdas vacías.
 */
export function useLista(categoria: string) {
  const q = useQuery(selectCategoryQueryOptions(categoria))
  const opciones: OpcionLista[] = (q.data ?? []).map((r) => ({ value: r.valor, label: r.nombre }))
  const etiqueta = (codigo: string | null | undefined) =>
    codigo == null || codigo === "" ? "—" : (opciones.find((o) => o.value === codigo)?.label ?? codigo)
  return { opciones, etiqueta, cargando: q.isPending }
}
