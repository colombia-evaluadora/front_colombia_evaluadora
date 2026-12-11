import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { BASE_INICIO } from "@/features/inicio/api/query/use-inicio-query"
import {
  toComparacion,
  toConfiguracionIndicador,
  toCorte,
  toIndicadoresApagados,
  type ComparacionRow,
  type ConfiguracionIndicadorRow,
  type CorteRow,
  type IndicadoresApagadosRow,
} from "@/features/inicio/api/rows"

const unaFila = <T>(rows: T[]) => rows[0] ?? null
const codigoUrl = (codigo: string) => encodeURIComponent(codigo)

export const fetchConfiguracionIndicador = (codigo: string) =>
  evalCol
    .getRows<ConfiguracionIndicadorRow>(`${BASE_INICIO}/indicadores/${codigoUrl(codigo)}/configuracion`)
    .then((r) => {
      const row = unaFila(r)
      return row ? toConfiguracionIndicador(row) : null
    })

/** `GET /inicio/indicadores/:codigo/configuracion`: plazo y umbrales del engranaje (H.1.IND.CNF.*). */
export function useConfiguracionIndicadorQuery(codigo: string | null) {
  return useQuery({
    queryKey: inicioKeys.configuracion(codigo ?? "none"),
    queryFn: () => fetchConfiguracionIndicador(codigo!),
    enabled: codigo != null,
  })
}

export const fetchComparacion = (codigo: string) =>
  evalCol.getRows<ComparacionRow>(`${BASE_INICIO}/tarjetas/${codigoUrl(codigo)}/comparacion`).then((r) => {
    const row = unaFila(r)
    return row ? toComparacion(row) : null
  })

/** `GET /inicio/tarjetas/:codigo/comparacion` (H.1.CMP.*). */
export function useComparacionQuery(codigo: string | null) {
  return useQuery({
    queryKey: inicioKeys.comparacion(codigo ?? "none"),
    queryFn: () => fetchComparacion(codigo!),
    enabled: codigo != null,
  })
}

export const fetchIndicadoresApagados = () =>
  evalCol.getRows<IndicadoresApagadosRow>(`${BASE_INICIO}/indicadores-apagados`).then((r) => {
    const row = unaFila(r)
    return row ? toIndicadoresApagados(row) : null
  })

/** `GET /inicio/indicadores-apagados` (Regla 43; solo ATE y STE). */
export function useIndicadoresApagadosQuery({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: inicioKeys.indicadoresApagados, queryFn: fetchIndicadoresApagados, enabled })
}

export const fetchCorte = () =>
  evalCol.getRows<CorteRow>(`${BASE_INICIO}/corte`).then((r) => {
    const row = unaFila(r)
    return row ? toCorte(row) : null
  })

/** `GET /inicio/corte`: corte común de los 15 indicadores territoriales (solo ATE y STE). */
export function useCorteQuery({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: inicioKeys.corte, queryFn: fetchCorte, enabled })
}
