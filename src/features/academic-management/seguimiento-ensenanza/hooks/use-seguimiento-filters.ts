import { useMemo } from "react"

import { seguimientoEnsenanzaRoute } from "@/router"

import type {
  SeguimientoFiltros,
  SeguimientoPanel,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"
import { rangoEfectivo } from "@/features/academic-management/seguimiento-ensenanza/lib/semana"

const texto = (valor: number | undefined) => (valor == null ? "" : String(valor))
const numero = (valor: string) => (valor ? Number(valor) : undefined)

export interface SeguimientoFilters {
  /** Lo aplicado, tal como se ve en el buscador. */
  panel: SeguimientoPanel
  search: string
  /** Lo que se consulta y se exporta: sin fechas, la semana en curso. */
  consulta: SeguimientoFiltros
  setSearch: (value: string) => void
  applyFilters: (values: SeguimientoPanel) => void
  clearAllFilters: () => void
}

export function useSeguimientoFilters(): SeguimientoFilters {
  const params = seguimientoEnsenanzaRoute.useSearch()
  const navigate = seguimientoEnsenanzaRoute.useNavigate()
  const { sede, jornada, grupo, asignatura, periodo, desde, hasta, search: busqueda } = params

  // `useSearchFiltros` reinicia su borrador cuando cambia la identidad de `filters`.
  const panel = useMemo<SeguimientoPanel>(
    () => ({
      sede: texto(sede),
      jornada: texto(jornada),
      grupo: texto(grupo),
      asignatura: texto(asignatura),
      periodo: texto(periodo),
      desde: desde ?? "",
      hasta: hasta ?? "",
    }),
    [sede, jornada, grupo, asignatura, periodo, desde, hasta],
  )
  const search = busqueda ?? ""
  const consulta = useMemo<SeguimientoFiltros>(
    () => ({ search, ...panel, ...rangoEfectivo(panel.desde, panel.hasta) }),
    [search, panel],
  )

  const setSearch = (value: string) => {
    navigate({ search: (prev) => ({ ...prev, search: value.trim() || undefined, page: 0 }), replace: true })
  }

  const applyFilters = (values: SeguimientoPanel) => {
    navigate({
      search: (prev) => ({
        ...prev,
        sede: numero(values.sede),
        jornada: numero(values.jornada),
        grupo: numero(values.grupo),
        asignatura: numero(values.asignatura),
        periodo: numero(values.periodo),
        desde: values.desde || undefined,
        hasta: values.hasta || undefined,
        page: 0,
      }),
      replace: true,
    })
  }

  const clearAllFilters = () => {
    navigate({
      search: (prev) => ({
        ...prev,
        search: undefined,
        sede: undefined,
        jornada: undefined,
        grupo: undefined,
        asignatura: undefined,
        periodo: undefined,
        desde: undefined,
        hasta: undefined,
        page: 0,
      }),
      replace: true,
    })
  }

  return { panel, search, consulta, setSearch, applyFilters, clearAllFilters }
}
