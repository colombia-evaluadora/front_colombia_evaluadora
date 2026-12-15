import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import type { DiaInhabil } from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import type { CalendarioArrastre } from "@/features/planeador/hooks/use-calendario-arrastre"
import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"

/** Lo que comparten la vista Semana y la vista Mes. */
export interface VistaCalendarioProps {
  actividades: ActividadCalendario[]
  clasesPorDia: Map<string, SesionCalendario[]>
  inhabiles: Map<string, DiaInhabil>
  hoy: string
  /** «Todos los niveles»: las barras llevan «Rótulo · Título · Nivel». */
  mostrarNivel: boolean
  rotuloPorReferente: Map<number, string>
  onAbrirActividad?: (id: number) => void
  onPrefetchActividad?: (id: number) => void
  onAbrirClase?: (clase: SesionCalendario) => void
  /** Hora de la clase sin cero a la izquierda («7:00»); el Planeador la deja «07:00». */
  horaSinCero?: boolean
  /** Días con clase y hábiles: los únicos donde se puede crear. */
  seleccionables: ReadonlySet<string>
  /** Arrastre sobre las celdas; sin él (sin permiso de crear) el fondo no es interactivo. */
  arrastre?: CalendarioArrastre
  /** Clic o Enter sobre un día (crear con esa fecha). */
  onDia?: (fecha: string) => void
}
