import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type {
  CierreDefinitivaPendiente,
  CierreHabilitacionPendiente,
  CierreSinNotaFinal,
  EstadoHabilitacion,
} from "@/features/academic-management/reports/api/types"

interface DefinitivaPendienteRow {
  fk_tperiodo_academico: number
  fk_tgrupo: number
  grado: string
  grupo: string
  fk_tperiodo_evaluacion: number
  periodo: string
  estudiantes: number | string
  no_calificable_desde: string | null
  grupo_etiqueta: string
}

interface HabilitacionPendienteRow {
  fk_tperiodo_academico: number
  periodo_academico: string
  fk_tgrupo: number
  grado: string
  grupo: string
  fk_tasignatura: number
  asignatura: string
  responsable: string | null
  fk_tactividad: number | null
  fk_tmatricula: number
  estudiante: string
  estado: EstadoHabilitacion
  estado_texto: string
  grupo_etiqueta: string
  fk_tperiodo_evaluacion: number | null
  periodo_evaluacion: string | null
  total: number | string
}

interface SinNotaFinalRow {
  fk_tmatricula: number
  estudiante: string
  fk_tgrupo: number
  grado: string
  grupo: string
  fk_tasignatura: number
  asignatura: string
  fk_tfuncionario: number | null
  responsable: string | null
  periodos_sin_nota: string
  causa_codigo: string
  causa: string
  puede_cerrar: boolean | null
  total: number | string
  grupo_etiqueta: string
  periodos: { fk_tperiodo_evaluacion: number; nombre: string }[] | null
}

/** El alcance es una lista de grupos o, sin ellos, sede + año + jornada (22023 si falta alguno). */
export interface CierreParams {
  grupos?: number[]
  sedeId?: number | null
  anio?: number | null
  jornadaId?: number | null
}

export interface CierreSinNotaFinalParams extends CierreParams {
  /** 0-based. */
  pageIndex?: number
  pageSize?: number
}

const PAGE_SIZE_POR_DEFECTO = 20

function tieneAlcance(params: CierreParams): boolean {
  if (params.grupos && params.grupos.length > 0) return true
  return params.sedeId != null && params.anio != null && params.jornadaId != null
}

function bodyAlcance(params: CierreParams) {
  return {
    GRUPOS: params.grupos?.length ? params.grupos : null,
    FK_TSEDE: params.sedeId ?? null,
    ANIO: params.anio ?? null,
    FK_TLV_JORNADA: params.jornadaId ?? null,
  }
}

const toDefinitivaPendiente = (row: DefinitivaPendienteRow): CierreDefinitivaPendiente => ({
  periodoAcademicoId: row.fk_tperiodo_academico,
  grupoId: row.fk_tgrupo,
  grado: row.grado,
  grupo: row.grupo,
  periodoId: row.fk_tperiodo_evaluacion,
  periodo: row.periodo,
  estudiantes: Number(row.estudiantes),
  // El back la manda como timestamp UTC (…T00:00:00.000Z): se corta, sin new Date(), para no cambiar de día.
  noCalificableDesde: row.no_calificable_desde?.slice(0, 10) ?? null,
  grupoEtiqueta: row.grupo_etiqueta,
})

const toHabilitacionPendiente = (row: HabilitacionPendienteRow): CierreHabilitacionPendiente => ({
  periodoAcademicoId: row.fk_tperiodo_academico,
  periodoAcademico: row.periodo_academico,
  grupoId: row.fk_tgrupo,
  grado: row.grado,
  grupo: row.grupo,
  asignaturaId: row.fk_tasignatura,
  asignatura: row.asignatura,
  responsable: row.responsable,
  actividadId: row.fk_tactividad,
  matriculaId: row.fk_tmatricula,
  estudiante: row.estudiante,
  estado: row.estado,
  estadoTexto: row.estado_texto,
  grupoEtiqueta: row.grupo_etiqueta,
  periodoEvaluacionId: row.fk_tperiodo_evaluacion,
  periodoEvaluacion: row.periodo_evaluacion,
  total: Number(row.total),
})

const toSinNotaFinal = (row: SinNotaFinalRow): CierreSinNotaFinal => ({
  matriculaId: row.fk_tmatricula,
  estudiante: row.estudiante,
  grupoId: row.fk_tgrupo,
  grado: row.grado,
  grupo: row.grupo,
  asignaturaId: row.fk_tasignatura,
  asignatura: row.asignatura,
  funcionarioId: row.fk_tfuncionario,
  responsable: row.responsable,
  periodosSinNota: row.periodos_sin_nota,
  causaCodigo: row.causa_codigo,
  causa: row.causa,
  puedeCerrar: row.puede_cerrar ?? false,
  total: Number(row.total),
  grupoEtiqueta: row.grupo_etiqueta,
  periodos: (row.periodos ?? []).map((p) => ({ id: p.fk_tperiodo_evaluacion, nombre: p.nombre })),
})

/** `POST /informes/cierre/definitivas-pendientes` (CIE.1). */
export function useCierreDefinitivasPendientesQuery(params: CierreParams) {
  return useQuery({
    meta: { offlineOptional: true },
    queryKey: informesKeys.cierreDefinitivasPendientes(params),
    queryFn: async () =>
      (
        await evalCol.postRows<DefinitivaPendienteRow>(
          "/informes/cierre/definitivas-pendientes",
          bodyAlcance(params),
        )
      ).map(toDefinitivaPendiente),
    enabled: tieneAlcance(params),
    staleTime: 1000 * 30,
  })
}

/** `POST /informes/cierre/habilitaciones-pendientes` (CIE.2), paginado con `total` en cada fila. */
export function useCierreHabilitacionesPendientesQuery(params: CierreSinNotaFinalParams) {
  return useQuery({
    meta: { offlineOptional: true },
    queryKey: informesKeys.cierreHabilitacionesPendientes(params),
    queryFn: async () => {
      const pageSize = params.pageSize ?? PAGE_SIZE_POR_DEFECTO
      const rows = (
        await evalCol.postRows<HabilitacionPendienteRow>("/informes/cierre/habilitaciones-pendientes", {
          ...bodyAlcance(params),
          LIMITE: pageSize,
          OFFSET: (params.pageIndex ?? 0) * pageSize,
        })
      ).map(toHabilitacionPendiente)
      return { rows, total: rows[0]?.total ?? 0 }
    },
    enabled: tieneAlcance(params),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  })
}

/** `POST /informes/cierre/sin-nota-final` (CIE.3), paginado con `total` en cada fila. */
export function useCierreSinNotaFinalQuery(params: CierreSinNotaFinalParams) {
  return useQuery({
    meta: { offlineOptional: true },
    queryKey: informesKeys.cierreSinNotaFinal(params),
    queryFn: async () => {
      const pageSize = params.pageSize ?? PAGE_SIZE_POR_DEFECTO
      const rows = (
        await evalCol.postRows<SinNotaFinalRow>("/informes/cierre/sin-nota-final", {
          ...bodyAlcance(params),
          LIMITE: pageSize,
          OFFSET: (params.pageIndex ?? 0) * pageSize,
        })
      ).map(toSinNotaFinal)
      return { rows, total: rows[0]?.total ?? 0 }
    },
    enabled: tieneAlcance(params),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  })
}
