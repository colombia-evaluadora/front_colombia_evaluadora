import * as React from "react"

import { paths } from "@/config/paths"
import { gestionAcademicaInformesRoute } from "@/router"

import type { InformesSearch } from "@/features/academic-management/reports/api/schema"
import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"
import type { FiltrosInforme } from "@/features/academic-management/reports/components/informe-filtros"
import type { DestinoPlanilla } from "@/features/academic-management/reports/components/pending-changes-banners"
import { guardarGruposAbiertos } from "@/features/academic-management/reports/utils/grupos-abiertos"

/** Todo el estado de la pantalla de Informes vive en la URL: filtros, períodos, grupos abiertos y pestaña activa. */
export function useInformesSearch() {
  const navigate = gestionAcademicaInformesRoute.useNavigate()
  const search = gestionAcademicaInformesRoute.useSearch()

  const setSearch = React.useCallback(
    (cambios: Partial<InformesSearch>) => {
      navigate({ search: (prev) => ({ ...prev, ...cambios }), replace: true })
    },
    [navigate],
  )

  const filtros = React.useMemo<FiltrosInforme>(
    () => ({
      sedeId: search.sede ?? null,
      anio: search.anio ?? null,
      jornadaId: search.jornada ?? null,
      periodoAcademicoId: search.ciclo ?? null,
    }),
    [search.sede, search.anio, search.jornada, search.ciclo],
  )

  const setFiltros = React.useCallback(
    (nuevos: FiltrosInforme) => {
      const cambio =
        nuevos.sedeId !== filtros.sedeId ||
        nuevos.anio !== filtros.anio ||
        nuevos.jornadaId !== filtros.jornadaId ||
        (nuevos.periodoAcademicoId ?? null) !== (filtros.periodoAcademicoId ?? null)
      setSearch({
        sede: nuevos.sedeId ?? undefined,
        anio: nuevos.anio ?? undefined,
        jornada: nuevos.jornadaId ?? undefined,
        ciclo: nuevos.periodoAcademicoId ?? undefined,
        // Periodos y grupos cuelgan de la cascada: no se arrastran a otra combinación.
        ...(cambio && { periodos: undefined, grupos: undefined, tab: undefined }),
      })
    },
    [setSearch, filtros],
  )

  const periodos = React.useMemo(() => search.periodos ?? [], [search.periodos])
  const periodosReales = React.useMemo(() => periodos.filter((id) => id !== PERIODO_FINAL_ID), [periodos])
  const gruposAbiertosIds = React.useMemo(() => search.grupos ?? [], [search.grupos])
  const activeTab = search.tab != null ? String(search.tab) : ""

  const setPeriodos = React.useCallback(
    (ids: number[]) => setSearch({ periodos: ids.length > 0 ? ids : undefined }),
    [setSearch],
  )

  const setActiveTab = React.useCallback(
    (id: number | undefined) => {
      setSearch({ tab: id })
      guardarGruposAbiertos(filtros, { grupos: gruposAbiertosIds, tab: id })
    },
    [setSearch, filtros, gruposAbiertosIds],
  )
  const setGruposAbiertos = React.useCallback(
    (ids: number[], tab?: number) => {
      setSearch({ grupos: ids.length > 0 ? ids : undefined, ...(tab != null && { tab }) })
      guardarGruposAbiertos(filtros, {
        grupos: ids,
        tab: tab ?? (activeTab !== "" ? Number(activeTab) : undefined),
      })
    },
    [setSearch, filtros, activeTab],
  )

  function irAPlanilla(destino: DestinoPlanilla) {
    navigate({
      to: paths.app.gestionAcademicaInformesPlanilla.getHref(
        destino.grupoId,
        destino.asignaturaId,
        destino.periodoId,
      ),
      // `to` es un href armado: el search no se tipa contra la ruta de la planilla.
      search: { ...search, filtro: destino.etiqueta } as typeof search,
    })
  }

  return {
    filtros,
    setFiltros,
    periodos,
    periodosReales,
    gruposAbiertosIds,
    activeTab,
    setPeriodos,
    setActiveTab,
    setGruposAbiertos,
    irAPlanilla,
  }
}
