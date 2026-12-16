import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type { FuenteObservacion } from "@/features/academic-management/reports/api/types/observacion-periodo"

interface FuenteRow {
  fecha: string | null
  actividad: string
  asignatura: string | null
  observacion: string | null
  estudiante: string | null
  estado_guardado: string | null
  origen_guardado: number | null
}

export interface FuentesParams {
  matriculaId: number
  periodoId: number
}

async function fetchFuentes(params: FuentesParams): Promise<FuenteObservacion[]> {
  const rows = await evalCol.postRows<FuenteRow>("/informes/observacion/fuentes", {
    FK_TMATRICULA: params.matriculaId,
    FK_TPERIODO_EVALUACION: params.periodoId,
  })
  return rows.map((row) => ({
    fecha: row.fecha,
    actividad: row.actividad,
    asignatura: row.asignatura,
    observacion: row.observacion,
    estudiante: row.estudiante,
    estadoGuardado: row.estado_guardado,
    origenGuardado: row.origen_guardado,
  }))
}

/** `POST /informes/observacion/fuentes`: las observaciones del período de un estudiante, de todas sus áreas. */
export function useObservacionFuentesQuery(params: FuentesParams | null) {
  return useQuery({
    queryKey: informesKeys.observacionFuentes(params ?? {}),
    queryFn: () => fetchFuentes(params!),
    enabled: params !== null,
    staleTime: 1000 * 10,
  })
}
