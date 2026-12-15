import * as React from "react"
import { useCanGoBack, useRouter } from "@tanstack/react-router"

import { paths } from "@/config/paths"
import { planeadorEstadisticaRoute } from "@/router"

import type { PlaneadorEstadisticaSearch } from "@/features/planeador/api/schema"

const sinVacios = (ids: number[]) => (ids.length > 0 ? ids : undefined)

/** El estado de «Estadística de mis actividades» vive en la URL: la vista se puede enlazar y sobrevive al refresco. */
export function usePlaneadorEstadisticaSearch() {
  const navigate = planeadorEstadisticaRoute.useNavigate()
  const search = planeadorEstadisticaRoute.useSearch()
  const router = useRouter()
  const canGoBack = useCanGoBack()

  const setSearch = React.useCallback(
    (cambios: Partial<PlaneadorEstadisticaSearch>) => {
      navigate({ search: (prev) => ({ ...prev, ...cambios }), replace: true })
    },
    [navigate],
  )
  const setPeriodos = React.useCallback((ids: number[]) => setSearch({ periodos: sinVacios(ids) }), [setSearch])
  const setGrupos = React.useCallback((ids: number[]) => setSearch({ grupos: sinVacios(ids) }), [setSearch])

  // Vuelve al listado como se dejó (pestaña y filtros); con enlace directo, a las actividades.
  const volver = React.useCallback(() => {
    if (canGoBack) router.history.back()
    else navigate({ to: paths.app.planeadorActividades.getHref() })
  }, [canGoBack, router, navigate])

  return { search, setSearch, setPeriodos, setGrupos, volver }
}
