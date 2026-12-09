import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"
import type { ActividadStatus } from "@/features/planeador/api/types/actividad"
import { clasesPendientes } from "@/features/planeador/lib/calendario-clases"

interface Entrada {
  actividades: ActividadCalendario[]
  clases: SesionCalendario[]
  estado: ActividadStatus | undefined
  soloAsistenciasPendientes: boolean
  hoy: string
}

/** Un contador elegido deja en el calendario solo lo suyo: sus barras, o solo las clases pendientes. */
export function contenidoVisible({ actividades, clases, estado, soloAsistenciasPendientes, hoy }: Entrada) {
  if (soloAsistenciasPendientes) return { actividades: [], clases: clasesPendientes(clases, hoy) }
  if (estado) return { actividades: actividades.filter((a) => a.status === estado), clases: [] }
  return { actividades, clases }
}
