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

/** La letra del calendario como la devuelve el back («Calendario A» → «A»; sso `fn_ed_calendario_texto`). */
export const letraCalendario = (nombre: string) => nombre.replace(/^\s*calendario\s+/i, "").trim()

/** Calendarios de la lista general `CALENDARIO`: ciclos y cronogramas se guardan y comparan por la letra. */
export function useCalendarios() {
  const q = useQuery(selectCategoryQueryOptions("CALENDARIO"))
  const opciones: OpcionLista[] = (q.data ?? []).map((r) => {
    const letra = letraCalendario(r.nombre)
    return { value: letra, label: letra }
  })
  return { opciones, cargando: q.isPending }
}
