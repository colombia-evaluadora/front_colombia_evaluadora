import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import type { EnrollmentModality } from "../types/academic-period"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

// `POST /periodos-academicos/contexto` (`fn_periodo_contexto`): con Sede + Jornada +
// Año (de la fecha de inicio) + Modalidad + Ciclo devuelve la Fecha límite de
// matrícula del calendario de cobertura publicado (Regla 29) y el período del año
// anterior que se puede copiar (Regla 114, solo en sedes con adscripción).
export interface PeriodContextParams {
  sedeId: string
  jornadaId: number
  startDate: string
  modality: EnrollmentModality
  cycle: number
}

export interface PeriodContext {
  coverageDeadline: string | null
  previousYearPeriodId: number | null
  previousYearPeriodName: string | null
}

interface PeriodContextRow {
  fecha_limite_cobertura: string | null
  periodo_anio_anterior_id: number | null
  periodo_anio_anterior: string | null
}

function toPeriodBody(params: PeriodContextParams) {
  return {
    FK_SEDE: Number(params.sedeId),
    FK_JORNADA: params.jornadaId,
    FECHA_INICIO: params.startDate,
    MODALIDAD_MATRICULA: params.modality,
    CICLO: params.cycle,
  }
}

export async function fetchPeriodContext(params: PeriodContextParams): Promise<PeriodContext> {
  const raw = await api.query<{ rows: PeriodContextRow[] }>(
    "/eval-col/periodos-academicos/contexto",
    toPeriodBody(params),
  )
  const row = raw.rows?.[0]
  return {
    coverageDeadline: row?.fecha_limite_cobertura?.slice(0, 10) ?? null,
    previousYearPeriodId: row?.periodo_anio_anterior_id ?? null,
    previousYearPeriodName: row?.periodo_anio_anterior ?? null,
  }
}

export function usePeriodContextQuery(params: PeriodContextParams) {
  const complete = !!params.sedeId && !!params.jornadaId && !!params.startDate && params.cycle >= 1
  return useQuery({
    queryKey: academicPeriodKeys.academicPeriods.context(params),
    queryFn: () => fetchPeriodContext(params),
    enabled: complete,
  })
}

export interface StudentsWithoutGroup {
  especialidad: string
  grado: string
  cantidad: number
}

// `POST /periodos-academicos/continuan-sin-grupo` (Regla 114): previa de guardar.
// Por especialidad y grado siguiente, los adscritos del año anterior que continúan
// hacia el período sin un grupo con cupo que dicte su especialidad. `id` vacío al crear.
export async function fetchStudentsWithoutGroup(
  params: PeriodContextParams & { id?: number },
): Promise<StudentsWithoutGroup[]> {
  const raw = await api.query<{ rows: StudentsWithoutGroup[] }>(
    "/eval-col/periodos-academicos/continuan-sin-grupo",
    { ...toPeriodBody(params), ID: params.id ?? null },
  )
  return (raw.rows ?? []).filter((r) => r.cantidad > 0)
}
