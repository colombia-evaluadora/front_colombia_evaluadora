import * as React from "react"

import { useGruposPeriodoQuery } from "@/features/academic-management/reports/api/query/use-grupos-periodo-query"
import { usePeriodosInformeQuery } from "@/features/academic-management/reports/api/query/use-periodos-informe-query"
import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"
import type { FiltrosInforme } from "@/features/academic-management/reports/components/informe-filtros"
import { leerGruposAbiertosGuardados } from "@/features/academic-management/reports/utils/grupos-abiertos"

export const MAX_GRUPOS_ABIERTOS = 8

interface UseInformeContextoParams {
  filtros: FiltrosInforme
  periodos: number[]
  periodosReales: number[]
  gruposAbiertosIds: number[]
  activeTab: string
  setPeriodos: (ids: number[]) => void
  setGruposAbiertos: (ids: number[], tab?: number) => void
}

/** Períodos y grupos de la cascada, su sincronización con la URL y los grupos abiertos como pestañas. */
export function useInformeContexto({
  filtros,
  periodos,
  periodosReales,
  gruposAbiertosIds,
  activeTab,
  setPeriodos,
  setGruposAbiertos,
}: UseInformeContextoParams) {
  const periodosQuery = usePeriodosInformeQuery(filtros)
  const gruposQuery = useGruposPeriodoQuery(filtros)

  const periodosDisponibles = React.useMemo(() => periodosQuery.data ?? [], [periodosQuery.data])
  const grupos = React.useMemo(() => gruposQuery.data ?? [], [gruposQuery.data])

  React.useEffect(() => {
    if (periodosDisponibles.length === 0) return
    const validos = periodos.filter(
      (id) => id === PERIODO_FINAL_ID || periodosDisponibles.some((p) => p.id === id),
    )
    if (validos.length === periodos.length && validos.length > 0) return
    const enCurso = periodosDisponibles.filter((p) => p.enCurso).map((p) => p.id)
    setPeriodos(
      validos.length > 0 ? validos : enCurso.length > 0 ? enCurso : [periodosDisponibles[0].id],
    )
  }, [periodosDisponibles, periodos, setPeriodos])

  React.useEffect(() => {
    if (grupos.length === 0) return
    const vigentes = gruposAbiertosIds.filter((id) => grupos.some((g) => g.grupoId === id))
    const guardados = gruposAbiertosIds.length === 0 ? leerGruposAbiertosGuardados(filtros) : null
    const guardadosVigentes =
      guardados?.grupos.filter((id) => grupos.some((g) => g.grupoId === id)) ?? []
    const abiertos =
      vigentes.length > 0
        ? vigentes
        : guardadosVigentes.length > 0
          ? guardadosVigentes
          : [grupos[0].grupoId]
    const tabGuardado =
      guardados?.tab != null && abiertos.includes(guardados.tab) ? guardados.tab : undefined
    const tabVigente = abiertos.includes(Number(activeTab))
      ? undefined
      : (tabGuardado ?? abiertos[0])
    if (vigentes.length === gruposAbiertosIds.length && vigentes.length > 0 && tabVigente == null) {
      return
    }
    setGruposAbiertos(abiertos, tabVigente)
  }, [grupos, gruposAbiertosIds, activeTab, filtros, setGruposAbiertos])

  const cascadaCompleta =
    filtros.sedeId != null && filtros.anio != null && filtros.jornadaId != null

  const gruposAbiertos = grupos.filter((g) => gruposAbiertosIds.includes(g.grupoId))
  const gruposDisponibles = grupos.filter((g) => !gruposAbiertosIds.includes(g.grupoId))
  const topeAlcanzado = gruposAbiertosIds.length >= MAX_GRUPOS_ABIERTOS
  const grupoActivoId = Number(activeTab)
  const grupoActivo = grupos.find((g) => g.grupoId === grupoActivoId)
  const periodosCerrados = periodosDisponibles.filter((p) => p.cerrado).map((p) => p.id)
  const nombrePeriodo = (id: number) => periodosDisponibles.find((p) => p.id === id)?.nombre ?? String(id)
  const periodosNombrados = periodosReales.map((id) => ({ id, nombre: nombrePeriodo(id) }))

  function agregarGrupo(grupoId: number) {
    if (gruposAbiertosIds.length >= MAX_GRUPOS_ABIERTOS) return
    setGruposAbiertos([...gruposAbiertosIds, grupoId], grupoId)
  }

  function cerrarGrupo(grupoId: number) {
    if (gruposAbiertosIds.length <= 1) return
    const restantes = gruposAbiertosIds.filter((id) => id !== grupoId)
    setGruposAbiertos(restantes, String(grupoId) === activeTab ? restantes[0] : undefined)
  }

  return {
    periodosQuery,
    gruposQuery,
    periodosDisponibles,
    grupos,
    cascadaCompleta,
    gruposAbiertos,
    gruposDisponibles,
    topeAlcanzado,
    grupoActivoId,
    grupoActivo,
    periodosCerrados,
    periodosNombrados,
    nombrePeriodo,
    agregarGrupo,
    cerrarGrupo,
  }
}
