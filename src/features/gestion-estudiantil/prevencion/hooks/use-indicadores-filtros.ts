"use no memo"

import { useCallback, useMemo, useState } from "react"

import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import {
  useOpcionesMotivosRetiroQuery,
  useOpcionesPeriodosAcademicosQuery,
  useOpcionesPeriodosQuery,
} from "@/features/gestion-estudiantil/prevencion/api/query/use-opciones-prevencion-query"
import {
  INDICADORES_FILTROS_VACIOS,
  type IndicadoresFiltros,
} from "@/features/gestion-estudiantil/prevencion/api/types"
import { useAmbitoPrevencion } from "@/features/gestion-estudiantil/prevencion/hooks/use-ambito-prevencion"
import { AGRUPACIONES, toIndicadoresFilters } from "@/features/gestion-estudiantil/prevencion/utils/indicadores"
import { opcionesPeriodoAcademico, opcionesPeriodoEvaluacion } from "@/features/gestion-estudiantil/prevencion/utils/periodos"

/**
 * Filtros aplicados y borrador del panel de Indicadores. Sin período elegido el backend usa el vigente;
 * Sede → Jornada salen de `/opciones/sedes-jornadas`; el Período de Evaluación depende del Período Académico del borrador.
 */
export function useIndicadoresFiltros() {
  const [filtros, setFiltros] = useState<IndicadoresFiltros>(INDICADORES_FILTROS_VACIOS)
  const [borrador, setBorrador] = useState<IndicadoresFiltros>(INDICADORES_FILTROS_VACIOS)

  const aplicadas = useAmbitoPrevencion(filtros.sede)
  const delBorrador = useAmbitoPrevencion(borrador.sede)
  const establecimientoId = aplicadas.establecimientoId

  const periodosAcademicos = useOpcionesPeriodosAcademicosQuery(delBorrador.establecimientoId)
  const periodos = useOpcionesPeriodosQuery({
    establecimiento: delBorrador.establecimientoId,
    periodoAcademico: borrador.periodoAcademico ? Number(borrador.periodoAcademico) : null,
  })
  const motivos = useOpcionesMotivosRetiroQuery()

  const periodoAcademicoOpciones = useMemo(
    () => opcionesPeriodoAcademico(periodosAcademicos.data ?? [], borrador.sede),
    [periodosAcademicos.data, borrador.sede],
  )
  const periodoOpciones = useMemo(() => opcionesPeriodoEvaluacion(periodos.data ?? [], borrador.sede), [periodos.data, borrador.sede])
  const motivoOpciones = useMemo<Opcion[]>(
    () => (motivos.data ?? []).map((m) => ({ value: m.valor, label: m.nombre })),
    [motivos.data],
  )

  const applyFilters = useCallback((next: IndicadoresFiltros) => {
    setFiltros(next)
    setBorrador(next)
  }, [])
  const onClearAll = useCallback(() => {
    setFiltros(INDICADORES_FILTROS_VACIOS)
    setBorrador(INDICADORES_FILTROS_VACIOS)
  }, [])

  const queryFilters = useMemo(
    () => (establecimientoId == null ? null : toIndicadoresFilters(establecimientoId, filtros)),
    [establecimientoId, filtros],
  )

  const opciones = useMemo(
    () => ({
      periodosAcademicos: periodoAcademicoOpciones,
      periodos: periodoOpciones,
      sedes: delBorrador.sedeOpciones,
      jornadas: delBorrador.jornadaOpciones,
      agrupaciones: AGRUPACIONES,
      motivos: motivoOpciones,
    }),
    [periodoAcademicoOpciones, periodoOpciones, delBorrador.sedeOpciones, delBorrador.jornadaOpciones, motivoOpciones],
  )

  return {
    filtros,
    queryFilters,
    establecimientoId,
    sinEstablecimiento: aplicadas.sinSedes,
    applyFilters,
    onClearAll,
    onDraftChange: setBorrador,
    opciones,
  }
}
