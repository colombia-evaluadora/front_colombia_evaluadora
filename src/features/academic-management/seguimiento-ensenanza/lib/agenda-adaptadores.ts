import type { DiaInhabil } from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import {
  toActividadCalendario,
  type ActividadCalendario,
} from "@/features/planeador/api/query/use-actividades-calendario-query"
import type { ActividadesStatsCounts } from "@/features/planeador/api/query/use-actividades-stats-query"
import type {
  AgendaActividadDto,
  AgendaClaseDto,
  AgendaResumenDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

const dia = (fecha: string) => fecha.slice(0, 10)

/** `grado_grupo` junta el código del grado y el del grupo («6A»); la celda de la clase los pinta separados. */
function separarGrado(gradoGrupo: string | null, grupo: string): string {
  if (!gradoGrupo) return ""
  return gradoGrupo.endsWith(grupo) ? gradoGrupo.slice(0, gradoGrupo.length - grupo.length) : gradoGrupo
}

export function toActividadAgenda(row: AgendaActividadDto): ActividadCalendario {
  return toActividadCalendario(row)
}

/** Lo que el calendario de clases no recibe de la agenda (asistencia, jornada, horas) va en cero: la agenda es de solo lectura. */
export function toSesionCalendario(row: AgendaClaseDto): SesionCalendario {
  return {
    fecha: dia(row.fecha),
    bloque: row.bloque,
    fk_grupo: row.fk_tgrupo,
    grupo: row.grupo,
    grado: separarGrado(row.grado_grupo, row.grupo),
    grado_nombre: row.grado_grupo ?? "",
    jornada: "",
    jornada_nombre: "",
    fk_asignatura: row.fk_tasignatura,
    asignatura: row.asignatura,
    es_formativa: false,
    fk_tactividad: null,
    actividad: null,
    hora_inicio: row.hora_inicio,
    hora_fin: row.hora_fin,
    estado_sesion: row.estado_sesion ?? "SIN_ESTADO",
    total_estudiantes: 0,
    a_tiempo: 0,
    tarde: 0,
    ausentes: 0,
    horas: 0,
  }
}

export function clasesDeAgenda(rows: AgendaClaseDto[]): SesionCalendario[] {
  return rows.filter((r) => !r.dia_inhabil).map(toSesionCalendario)
}

/** El backend no dice el tipo ni el motivo del día inhábil: se rotula como suspensión sin motivo. */
export function diasInhabilesDeAgenda(rows: AgendaClaseDto[]): DiaInhabil[] {
  const fechas = new Set(rows.filter((r) => r.dia_inhabil).map((r) => dia(r.fecha)))
  return [...fechas].map((fecha) => ({ fecha, jornada: null, tipo: "SUSPENSION", motivo: null }))
}

interface FiltroAgenda {
  grupoId?: number
  asignaturaId?: number
}

/** Grado/Grupo y Área de la barra, aplicados en el cliente: el backend no filtra la agenda por ellos. */
export function filtrarAgenda<T extends { fk_tgrupo: number | null; fk_tasignatura: number | null }>(
  rows: T[],
  { grupoId, asignaturaId }: FiltroAgenda,
): T[] {
  if (grupoId == null && asignaturaId == null) return rows
  return rows.filter(
    (r) => (grupoId == null || r.fk_tgrupo === grupoId) && (asignaturaId == null || r.fk_tasignatura === asignaturaId),
  )
}

/** Áreas (asignaturas) que aparecen en la agenda, por nombre, para el filtro «Área». */
export function areasDeAgenda(
  rows: ReadonlyArray<{ fk_tasignatura: number | null; asignatura: string | null }>,
): Array<{ id: number; nombre: string }> {
  const areas = new Map<number, string>()
  for (const { fk_tasignatura, asignatura } of rows) {
    if (fk_tasignatura != null && asignatura && !areas.has(fk_tasignatura)) areas.set(fk_tasignatura, asignatura)
  }
  return [...areas]
    .map(([id, nombre]) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
}

/** Las tarjetas del calendario hablan en estados del Planeador; la agenda no trae «completadas». */
export function toConteos(resumen: AgendaResumenDto | undefined): ActividadesStatsCounts | undefined {
  if (!resumen) return undefined
  return {
    programada: resumen.programadas,
    "en-curso": resumen.en_curso,
    "por-calificar": resumen.por_calificar,
    retrasada: resumen.retrasadas,
    completada: 0,
    asistenciasPendientes: resumen.asistencias_pendientes,
  }
}
