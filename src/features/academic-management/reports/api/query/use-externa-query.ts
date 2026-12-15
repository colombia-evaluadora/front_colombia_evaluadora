import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type {
  FilaPlanillaExterna,
  HistorialExternaParams,
  HistorialNotaExterna,
  PlanillaExternaParams,
} from "@/features/academic-management/reports/api/types/externa"

interface PlanillaRow {
  fk_tmatricula: number
  estudiante: string
  documento: string | null
  fk_tasignatura: number
  asignatura: string
  abreviacion: string | null
  institucion: string | null
  es_numerico: boolean | null
  formato_valor: string | null
  nota_maxima: number | null
  nota_minima: number | null
  decimales: number | null
  fk_tescala: number | null
  valoraciones: ValoracionRow[] | null
  fk_tnota_externa: number | null
  porcentaje: number | null
  nota: number | null
  fk_tescala_valoracion: number | null
  valoracion: string | null
  fk_tarchivo_soporte: number | null
  soporte: string | null
  observacion: string | null
  registrada_en: string | null
}

interface ValoracionRow {
  id: number
  nombre: string
  abreviacion: string | null
  porcentaje_min: number | null
  porcentaje_max: number | null
}

interface HistorialRow {
  fk_tnota_externa: number
  porcentaje: number | null
  nota: number | null
  valoracion: string | null
  institucion: string | null
  fk_tarchivo_soporte: number | null
  soporte: string | null
  observacion: string | null
  motivo_correccion: string | null
  vigente: boolean | null
  registrada_en: string | null
  registrada_por: string | null
}

async function fetchPlanilla(params: PlanillaExternaParams): Promise<FilaPlanillaExterna[]> {
  const rows = await evalCol.postRows<PlanillaRow>("/informes/externa/planilla", {
    FK_TGRUPO: params.grupoId,
    FK_TPERIODO_EVALUACION: params.periodoId,
  })
  return rows.map((row) => ({
    matriculaId: row.fk_tmatricula,
    estudiante: row.estudiante,
    documento: row.documento,
    asignaturaId: row.fk_tasignatura,
    asignatura: row.asignatura,
    abreviacion: row.abreviacion,
    institucion: row.institucion,
    esNumerico: row.es_numerico ?? false,
    formatoValor: row.formato_valor,
    notaMaxima: row.nota_maxima,
    notaMinima: row.nota_minima,
    decimales: row.decimales,
    escalaId: row.fk_tescala,
    valoraciones: (row.valoraciones ?? []).map((v) => ({
      id: v.id,
      nombre: v.nombre,
      abreviacion: v.abreviacion,
      porcentajeMin: v.porcentaje_min,
      porcentajeMax: v.porcentaje_max,
    })),
    notaExternaId: row.fk_tnota_externa,
    porcentaje: row.porcentaje,
    nota: row.nota,
    escalaValoracionId: row.fk_tescala_valoracion,
    valoracion: row.valoracion,
    archivoSoporteId: row.fk_tarchivo_soporte,
    soporte: row.soporte,
    observacion: row.observacion,
    registradaEn: row.registrada_en,
  }))
}

async function fetchHistorial(params: HistorialExternaParams): Promise<HistorialNotaExterna[]> {
  const rows = await evalCol.postRows<HistorialRow>("/informes/externa/historial", {
    FK_TMATRICULA: params.matriculaId,
    FK_TASIGNATURA: params.asignaturaId,
    FK_TPERIODO_EVALUACION: params.periodoId,
  })
  return rows.map((row) => ({
    notaExternaId: row.fk_tnota_externa,
    porcentaje: row.porcentaje,
    nota: row.nota,
    valoracion: row.valoracion,
    institucion: row.institucion,
    archivoSoporteId: row.fk_tarchivo_soporte,
    soporte: row.soporte,
    observacion: row.observacion,
    motivoCorreccion: row.motivo_correccion,
    vigente: row.vigente ?? false,
    registradaEn: row.registrada_en,
    registradaPor: row.registrada_por,
  }))
}

export function planillaExternaQueryOptions(params: PlanillaExternaParams) {
  return {
    queryKey: informesKeys.externaPlanilla(params),
    queryFn: () => fetchPlanilla(params),
    staleTime: 1000 * 10,
  }
}

/** `POST /informes/externa/planilla`: las áreas con institución externa del grupo, con su nota vigente si ya se registró. */
export function usePlanillaExternaQuery(params: PlanillaExternaParams | null, enabled = true) {
  return useQuery({
    ...planillaExternaQueryOptions(params ?? { grupoId: 0, periodoId: 0 }),
    queryKey: informesKeys.externaPlanilla(params ?? {}),
    enabled: params !== null && enabled,
  })
}

/** `POST /informes/externa/historial`: correcciones de una nota externa, la vigente y las anteriores. */
export function useHistorialExternaQuery(params: HistorialExternaParams | null) {
  return useQuery({
    queryKey: informesKeys.externaHistorial(params ?? {}),
    queryFn: () => fetchHistorial(params!),
    enabled: params !== null,
    staleTime: 1000 * 10,
  })
}
