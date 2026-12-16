import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"

import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"

/** Fila de `GET /asistencias/por-grupo/avisos` (sso V868). */
export interface AvisoAusenciaRow {
  pk_aviso: number
  fk_tmatricula: number
  estudiante: string
  /** Fecha de la ausencia: el back la devuelve como `yyyy-mm-ddThh:mm:ssZ`. */
  fecha: string
  /** `null` cuando el grupo registra la asistencia por día (Regla 115). */
  fk_tasignatura: number | null
  asignatura: string
  /** Siempre "Falla": el aviso del acudiente es de una ausencia. */
  tipo_ausencia: string
  explicacion: string | null
  /** Id del archivo de la excusa, si el acudiente adjuntó uno. */
  soporte: number | null
  informado_at: string
  total_count: number
}

export interface AvisoAusencia {
  id: number
  matricula: number
  estudiante: string
  /** `yyyy-mm-dd`: la ausencia, tal como la devuelve el back. */
  fecha: string
  asignaturaId: number | null
  asignatura: string
  tipoAusencia: string
  explicacion: string | null
  /** Id del archivo de la excusa. */
  soporte: number | null
  informadoAt: string
}

export interface AvisosAusencia {
  avisos: AvisoAusencia[]
  /** Avisos por revisar del grupo: el contador del encabezado. */
  total: number
}

/** La fecha del back llega con la hora; la cola se cruza con las celdas por día. */
function aDia(fecha: string): string {
  return fecha.slice(0, 10)
}

export function toAvisosAusencia(rows: AvisoAusenciaRow[]): AvisosAusencia {
  return {
    avisos: rows.map((fila) => ({
      id: fila.pk_aviso,
      matricula: fila.fk_tmatricula,
      estudiante: fila.estudiante,
      fecha: aDia(fila.fecha),
      asignaturaId: fila.fk_tasignatura,
      asignatura: fila.asignatura,
      tipoAusencia: fila.tipo_ausencia,
      explicacion: fila.explicacion,
      soporte: fila.soporte,
      informadoAt: fila.informado_at,
    })),
    total: rows[0]?.total_count ?? 0,
  }
}

/**
 * Regla 123: la cola de avisos de ausencia del grupo. No sigue el período ni
 * la asignatura del encabezado: son los avisos de todos los días del grupo.
 */
export async function fetchAvisosAusencia(grupo: number): Promise<AvisosAusencia> {
  const raw = await api.get<{ rows?: AvisoAusenciaRow[] } | AvisoAusenciaRow[]>(
    "/eval-col/asistencias/por-grupo/avisos",
    { params: { GRUPO: grupo } },
  )
  const rows = Array.isArray(raw) ? raw : (raw.rows ?? [])
  return toAvisosAusencia(rows)
}

/**
 * Los avisos del grupo elegido. `params` es `null` cuando no hay grupo o el
 * usuario no es Responsable de grupo: entonces no se consulta nada.
 */
export function useAvisosAusenciaQuery(params: { GRUPO: number } | null) {
  return useQuery({
    queryKey: asistenciaKeys.avisosPorGrupo(params?.GRUPO ?? "none"),
    queryFn: () => fetchAvisosAusencia(params!.GRUPO),
    enabled: params != null,
    staleTime: 30_000,
  })
}
