import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import type { PeriodoInforme } from "@/features/academic-management/reports/api/types"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

export interface PeriodoRow {
  fk_tperiodo_evaluacion: number
  codigo: string | null
  nombre: string
  /** Acá se llama `abreviacion` a secas; en `/informes/grupo`, `/informes/historial`
   *  y las dos alertas la misma columna es `periodo_abreviacion`. */
  abreviacion: string | null
  fecha_inicio: string
  fecha_fin: string
  porcentaje: number | null
  estado: string | null
  termino: boolean
  en_curso: boolean
  calificable: boolean
  periodo_cerrado?: boolean | null
  fk_tperiodo_academico: number
  periodo_academico: string | null
  fk_tsede: number
  sede_nombre: string | null
  fk_tlv_jornada: number
  jornada: string | null
  anio: number
}

export function toPeriodo(row: PeriodoRow): PeriodoInforme {
  return {
    id: row.fk_tperiodo_evaluacion,
    nombre: row.nombre,
    abreviacion: row.abreviacion,
    fechaInicio: row.fecha_inicio,
    fechaFin: row.fecha_fin,
    termino: row.termino,
    enCurso: row.en_curso,
    calificable: row.calificable,
    cerrado: row.periodo_cerrado ?? false,
    sede: row.sede_nombre,
    jornada: row.jornada,
  }
}

export interface PeriodosInformeParams {
  sedeId: number | null
  /** Número de año (2026), no una FK: `TANO_LECTIVO` es por establecimiento. */
  anio: number | null
  jornadaId: number | null
  periodoAcademicoId?: number | null
}

export const periodosInformeQueryKey = (params: PeriodosInformeParams) =>
  ["informes", "periodos", params] as const

/** `POST /informes/periodos`. `FK_TSEDE` y `FK_TLV_JORNADA` son obligatorios
 *  desde el cambio de contrato: antes aceptaba `{}` y devolvía todo el año de
 *  todas las sedes del alcance, con nombres repetidos e indistinguibles. */
export async function fetchPeriodosInforme(params: PeriodosInformeParams): Promise<PeriodoInforme[]> {
  const rows = await evalCol.postRows<PeriodoRow>("/informes/periodos", {
    FK_TSEDE: params.sedeId,
    ANIO: params.anio,
    FK_TLV_JORNADA: params.jornadaId,
    FK_TPERIODO_ACADEMICO: params.periodoAcademicoId ?? null,
  })
  return rows.map(toPeriodo)
}

export function usePeriodosInformeQuery(params: PeriodosInformeParams) {
  return useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey: periodosInformeQueryKey(params),
    queryFn: () => fetchPeriodosInforme(params),
    enabled: params.sedeId != null && params.anio != null && params.jornadaId != null,
    staleTime: 1000 * 60 * 5,
  })
}
