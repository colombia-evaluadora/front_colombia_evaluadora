import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type {
  PendienteEstudiante,
  PendienteResponsable,
  PendientesResumen,
} from "@/features/academic-management/reports/api/types"

interface ResumenRow {
  fk_tperiodo_evaluacion: number
  periodo: string
  responsables: number | string
  grupos: number | string
  estudiantes: number | string
}

interface ResponsableRow {
  fk_tfuncionario: number | null
  responsable: string | null
  fk_tgrupo: number
  grupo: string
  fk_tperiodo_evaluacion: number
  periodo: string
  fk_tasignatura: number
  asignatura: string
  asignatura_abrev: string | null
  causa_codigo: string
  causa: string
  estudiantes: number | string
  es_coordinacion: boolean | null
  puede_registrar_externa: boolean | null
  total: number | string
}

interface EstudianteRow {
  fk_tmatricula: number
  estudiante: string
  fk_tgrupo: number
  grupo: string
  fk_tperiodo_evaluacion: number
  periodo: string
  asignaturas: { asignatura: string; abrev: string | null; causa: string }[] | null
  cuantas: number | string
  alerta: boolean | null
  sin_notas_ninguna: boolean | null
  responsables: string | null
  total: number | string
}

export interface PendientesParams {
  /** Obligatorio: un grupo fuera de alcance responde 403 y uno inexistente 404. */
  grupos: number[]
  /** Vacío = todos los períodos No calificables sin definitivas. */
  periodos?: number[]
}

export interface PendientesPaginadosParams extends PendientesParams {
  /** 0-based. */
  pageIndex?: number
  pageSize?: number
}

export interface PendientesPagina<T> {
  rows: T[]
  total: number
}

const PAGE_SIZE_POR_DEFECTO = 20

function bodyBase(params: PendientesParams) {
  return {
    GRUPOS: params.grupos,
    PERIODOS: params.periodos?.length ? params.periodos : null,
  }
}

function bodyPaginado(params: PendientesPaginadosParams) {
  const pageSize = params.pageSize ?? PAGE_SIZE_POR_DEFECTO
  return { ...bodyBase(params), LIMITE: pageSize, OFFSET: (params.pageIndex ?? 0) * pageSize }
}

const toResumen = (row: ResumenRow): PendientesResumen => ({
  periodoId: row.fk_tperiodo_evaluacion,
  periodo: row.periodo,
  responsables: Number(row.responsables),
  grupos: Number(row.grupos),
  estudiantes: Number(row.estudiantes),
})

const toResponsable = (row: ResponsableRow): PendienteResponsable => ({
  funcionarioId: row.fk_tfuncionario,
  responsable: row.responsable,
  grupoId: row.fk_tgrupo,
  grupo: row.grupo,
  periodoId: row.fk_tperiodo_evaluacion,
  periodo: row.periodo,
  asignaturaId: row.fk_tasignatura,
  asignatura: row.asignatura,
  asignaturaAbrev: row.asignatura_abrev,
  causaCodigo: row.causa_codigo,
  causa: row.causa,
  estudiantes: Number(row.estudiantes),
  esCoordinacion: row.es_coordinacion ?? false,
  puedeRegistrarExterna: row.puede_registrar_externa ?? false,
  total: Number(row.total),
})

const toEstudiante = (row: EstudianteRow): PendienteEstudiante => ({
  matriculaId: row.fk_tmatricula,
  estudiante: row.estudiante,
  grupoId: row.fk_tgrupo,
  grupo: row.grupo,
  periodoId: row.fk_tperiodo_evaluacion,
  periodo: row.periodo,
  asignaturas: row.asignaturas ?? [],
  cuantas: Number(row.cuantas),
  alerta: row.alerta ?? false,
  sinNotasNinguna: row.sin_notas_ninguna ?? false,
  responsables: row.responsables,
  total: Number(row.total),
})

/** `POST /informes/pendientes/resumen` (PEN.1): por período, cuántos responsables,
 *  grupos y estudiantes tienen evaluaciones pendientes. Sin filas no hay aviso. */
export function usePendientesResumenQuery(params: PendientesParams) {
  return useQuery({
    // Aviso del momento: sin red no aplica.
    meta: { offlineOptional: true },
    queryKey: informesKeys.pendientesResumen(params),
    queryFn: async () =>
      (await evalCol.postRows<ResumenRow>("/informes/pendientes/resumen", bodyBase(params))).map(toResumen),
    enabled: params.grupos.length > 0,
    staleTime: 1000 * 30,
  })
}

/** `POST /informes/pendientes/responsables` (PEN.2): pestaña «Por Responsable de enseñanza». */
export function usePendientesResponsablesQuery(params: PendientesPaginadosParams, enabled = true) {
  return useQuery({
    meta: { offlineOptional: true },
    queryKey: informesKeys.pendientesResponsables(params),
    queryFn: async (): Promise<PendientesPagina<PendienteResponsable>> => {
      const rows = (
        await evalCol.postRows<ResponsableRow>("/informes/pendientes/responsables", bodyPaginado(params))
      ).map(toResponsable)
      return { rows, total: rows[0]?.total ?? 0 }
    },
    enabled: enabled && params.grupos.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  })
}

/** `POST /informes/pendientes/estudiantes` (PEN.3): pestaña «Por estudiante». */
export function usePendientesEstudiantesQuery(params: PendientesPaginadosParams, enabled = true) {
  return useQuery({
    meta: { offlineOptional: true },
    queryKey: informesKeys.pendientesEstudiantes(params),
    queryFn: async (): Promise<PendientesPagina<PendienteEstudiante>> => {
      const rows = (
        await evalCol.postRows<EstudianteRow>("/informes/pendientes/estudiantes", bodyPaginado(params))
      ).map(toEstudiante)
      return { rows, total: rows[0]?.total ?? 0 }
    },
    enabled: enabled && params.grupos.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  })
}
