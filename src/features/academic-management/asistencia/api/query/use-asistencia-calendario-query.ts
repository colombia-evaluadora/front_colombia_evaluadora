import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"

import type {
  AsistenciaCalendarioParams,
  EstadoClaseBackend,
  SesionCalendario,
} from "@/features/academic-management/asistencia/api/types/asistencia"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"
import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"

interface RawSesionCalendario
  extends Omit<
    SesionCalendario,
    "fk_grupo" | "fk_asignatura" | "grado" | "grado_nombre" | "jornada" | "jornada_nombre" | "estado_sesion"
  > {
  estado_sesion: EstadoClaseBackend
  vencida?: boolean
  fk_grupo?: number
  fk_tgrupo?: number
  fk_asignatura?: number
  fk_tasignatura?: number
  grado?: string
  grado_valor?: string
  jornada?: string
  jornada_valor?: string
}

function normalizarSesion(raw: RawSesionCalendario): SesionCalendario {
  return {
    ...raw,
    fecha: raw.fecha.slice(0, 10),
    estado_sesion: raw.estado_sesion,
    fk_grupo: raw.fk_grupo ?? raw.fk_tgrupo ?? 0,
    fk_asignatura: raw.fk_asignatura ?? raw.fk_tasignatura ?? 0,
    grado: raw.grado_valor ?? raw.grado ?? "",
    grado_nombre: raw.grado ?? raw.grado_valor ?? "",
    jornada: raw.jornada_valor ?? raw.jornada ?? "",
    jornada_nombre: raw.jornada ?? raw.jornada_valor ?? "",
  }
}

export async function fetchAsistenciaCalendario(
  params: AsistenciaCalendarioParams,
): Promise<SesionCalendario[]> {
  const raw = await api.get<{ rows: RawSesionCalendario[] } | RawSesionCalendario[]>(
    "/eval-col/asistencias/calendario",
    { params },
  )
  const rows = Array.isArray(raw) ? raw : (raw.rows ?? [])
  return rows.map(normalizarSesion)
}

export function useAsistenciaCalendarioQuery(params: AsistenciaCalendarioParams, enabled = true) {
  const queryClient = useQueryClient()
  const { GRUPO, ASIGNATURA, ...deSede } = params
  return useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey: asistenciaKeys.calendario(params),
    queryFn: () => fetchAsistenciaCalendario(params),
    enabled,
    // Acotado a un grupo o una [Área] (la planilla): mientras llega, o sin red, sirve el calendario de la sede si ya está en caché.
    placeholderData:
      GRUPO != null || ASIGNATURA != null
        ? () => queryClient.getQueryData<SesionCalendario[]>(asistenciaKeys.calendario(deSede))
        : undefined,
  })
}

// Función estable: así `useQueries` no recalcula el resultado en cada render.
function juntarSesiones(results: { data?: SesionCalendario[] }[]) {
  return results.flatMap((r) => r.data ?? [])
}

/** Sesiones de varios meses juntas; cada mes comparte caché con `useAsistenciaCalendarioQuery`. */
export function useAsistenciaCalendarioMesesQuery(
  base: Omit<AsistenciaCalendarioParams, "ANIO" | "MES">,
  meses: { anio: number; mes: number }[],
) {
  return useQueries({
    queries: meses.map(({ anio, mes }) => {
      const params = { ...base, ANIO: anio, MES: mes }
      return {
        meta: offlineMeta(TTL_OFFLINE.grupo),
        queryKey: asistenciaKeys.calendario(params),
        queryFn: () => fetchAsistenciaCalendario(params),
      }
    }),
    combine: juntarSesiones,
  })
}
