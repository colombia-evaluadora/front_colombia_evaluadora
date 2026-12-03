import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"

import type { SolicitudAprobacionAsistencia } from "@/features/academic-management/asistencia/api/types/asistencia"
import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"

/** Regla 75: solicitudes de corrección de asistencia que el coordinador puede resolver. */
export function useAprobacionesAsistenciaQuery(enabled: boolean) {
  return useQuery({
    // Aviso del coordinador: aprobar necesita red, así que si sin red no
    // está guardado la pantalla no queda "incompleta".
    meta: { offlineOptional: true },
    queryKey: asistenciaKeys.aprobaciones(),
    queryFn: async () => {
      const raw = await api.get<{ rows: SolicitudAprobacionAsistencia[] } | SolicitudAprobacionAsistencia[]>(
        "/eval-col/aprobaciones/pendientes",
        { params: { tipo: "CORRECCION_ASISTENCIA" } },
      )
      return Array.isArray(raw) ? raw : (raw.rows ?? [])
    },
    enabled,
  })
}

/** Una tarjeta del banner: las solicitudes de una misma clase (grupo + asignatura/actividad + fecha). */
export interface SesionSolicitudes {
  clave: string
  fkGrupo: number
  fkAsignatura: number | null
  fkActividad: number | null
  /** Planilla diaria (TASISTENCIA_DIARIA): una por grupo y día. */
  diaria: boolean
  grupo: string
  materia: string
  fecha: string | null
  solicitante: string | null
  solicitudes: SolicitudAprobacionAsistencia[]
}

/** Clase = grupo + asignatura/actividad + fecha de la sesión. */
export function agruparPorSesion(solicitudes: SolicitudAprobacionAsistencia[]): SesionSolicitudes[] {
  const porSesion = new Map<string, SesionSolicitudes>()
  for (const s of solicitudes) {
    const fecha = (s.fecha ?? s.valor_anterior?.fecha)?.slice(0, 10) ?? null
    const diaria = s.tabla_objeto === "TASISTENCIA_DIARIA"
    // La planilla diaria (sso V747) no tiene asignatura: es una tarjeta por grupo y día.
    const clave = `${s.fk_tgrupo}|${diaria ? "diaria" : s.fk_tasignatura}|${s.fk_tactividad}|${fecha}`
    const sesion = porSesion.get(clave) ?? {
      clave,
      fkGrupo: s.fk_tgrupo,
      fkAsignatura: diaria ? null : s.fk_tasignatura,
      fkActividad: s.fk_tactividad,
      diaria,
      grupo: s.grupo,
      materia: s.actividad ?? s.asignatura ?? (diaria ? "Asistencia diaria" : ""),
      fecha,
      solicitante: s.solicitante,
      solicitudes: [],
    }
    sesion.solicitudes.push(s)
    porSesion.set(clave, sesion)
  }
  return [...porSesion.values()]
}
