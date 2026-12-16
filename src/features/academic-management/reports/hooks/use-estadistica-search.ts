import * as React from "react"

import { paths } from "@/config/paths"
import { estadisticaRendimientoRoute } from "@/router"

import type { EstadisticaSearch } from "@/features/academic-management/reports/api/schema"
import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"

export type ContextoEstadistica = Pick<EstadisticaSearch, "establecimientos" | "sedes" | "anio" | "jornadas" | "academicos">

/** Todo el estado de la Estadística de rendimiento vive en la URL, como el de Informes. */
export function useEstadisticaSearch() {
  const navigate = estadisticaRendimientoRoute.useNavigate()
  const search = estadisticaRendimientoRoute.useSearch()

  const setSearch = React.useCallback(
    (cambios: Partial<EstadisticaSearch>) => {
      navigate({ search: (prev) => ({ ...prev, ...cambios }), replace: true })
    },
    [navigate],
  )

  const setContexto = React.useCallback(
    (cambios: ContextoEstadistica) => {
      // Períodos de evaluación y grupos cuelgan de la cascada: no se arrastran a otra combinación.
      setSearch({ ...cambios, periodos: undefined, grupos: undefined })
    },
    [setSearch],
  )

  const setPeriodos = React.useCallback(
    (ids: number[]) => {
      const ultimo = ids.at(-1)
      // El Informe final no se combina con los demás períodos: el último que se marca manda.
      const depurados = ultimo === PERIODO_FINAL_ID ? [PERIODO_FINAL_ID] : ids.filter((id) => id !== PERIODO_FINAL_ID)
      setSearch({ periodos: depurados.length > 0 ? depurados : undefined })
    },
    [setSearch],
  )

  const setGrupos = React.useCallback(
    (ids: number[]) => setSearch({ grupos: ids.length > 0 ? ids : undefined }),
    [setSearch],
  )

  const volver = React.useCallback(() => {
    navigate({
      to: paths.app.gestionAcademicaInformes.getHref(),
      // `to` es un href armado: el search no se tipa contra la ruta de Informes.
      search: { sede: search.sedes?.[0], anio: search.anio, jornada: search.jornadas?.[0] } as unknown as typeof search,
    })
  }, [navigate, search.sedes, search.anio, search.jornadas])

  return { search, setSearch, setContexto, setPeriodos, setGrupos, volver }
}
