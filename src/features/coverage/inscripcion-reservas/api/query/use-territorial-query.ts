import { useQuery } from "@tanstack/react-query"

import { isNotFoundError } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { datos } from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import type { ContextoTerritorial } from "@/features/coverage/inscripcion-reservas/api/types/territorial"

export const TERRITORIAL_BASE = "/cobertura-academica/entidad-territorial"

const all = ["entidad-territorial"] as const

export const territorialKeys = {
  all,
  contexto: [...all, "contexto"] as const,
}

/**
 * Lista de Valores del tema de una orientación (3.10; sso V430). La administra Configuración › Lista de
 * valores; la orientación guarda el `pk_lista_valor` (FK_TLV_TEMA).
 */
export const LISTA_TEMAS_ORIENTACION = "TEMA_ORIENTACION_TERRITORIAL"

export interface TemaOrientacion {
  /** `pk_lista_valor`: lo que viaja como FK_TLV_TEMA. */
  value: number
  label: string
  /** Código estable del valor (COBERTURA, PERMANENCIA…): el sistema preselecciona por él. */
  valor: string
}

/** Temas habilitados, en el orden de la lista. */
export function useTemasOrientacionQuery() {
  return useQuery({
    ...selectCategoryQueryOptions(LISTA_TEMAS_ORIENTACION),
    select: (rows): TemaOrientacion[] => rows.map((r) => ({ value: r.pk_lista_valor, label: r.nombre, valor: r.valor })),
  })
}

export async function fetchContextoTerritorial() {
  try {
    return datos(
      await evalCol.getRow<{ datos: ContextoTerritorial | null }>(
        `${TERRITORIAL_BASE}/contexto`,
      ),
    )
  } catch (e) {
    const status = (e as { response?: { status?: number } })?.response?.status
    if (isNotFoundError(e) || status === 403) return null
    throw e
  }
}

/** Rol territorial del usuario y sus establecimientos; null si no es territorial. */
export function useContextoTerritorialQuery() {
  return useQuery({
    queryKey: territorialKeys.contexto,
    // Solo un 403/404 significa «no es territorial»; un fallo de red o un 500 quedan como error para reintentar.
    queryFn: fetchContextoTerritorial,
    staleTime: Infinity,
  })
}

/** Valores de una Lista de Valores para un filtro: [valor, nombre], con el pk o el código como valor. */
export function useListaFiltroQuery(categoria: string, valor: "pk" | "codigo") {
  return useQuery({
    ...selectCategoryQueryOptions(categoria),
    select: (rows) => rows.map((r): [string, string] => [valor === "pk" ? String(r.pk_lista_valor) : r.valor, r.nombre]),
  })
}
