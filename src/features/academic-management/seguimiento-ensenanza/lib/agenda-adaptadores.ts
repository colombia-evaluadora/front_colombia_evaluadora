import type {
  DiaInhabil,
  TipoDiaInhabil,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import {
  toActividadCalendario,
  type ActividadCalendario,
} from "@/features/planeador/api/query/use-actividades-calendario-query"
import type { ActividadesStatsCounts } from "@/features/planeador/api/query/use-actividades-stats-query"
import { sumarDias } from "@/features/planeador/lib/calendario-fechas"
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
    grado_grupo: row.grado_grupo ?? undefined,
    fk_tsede: row.fk_tsede ?? undefined,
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

const TIPOS_INHABIL: readonly string[] = ["FESTIVO", "SUSPENSION", "VACACIONES"]

/** Tipo y motivo del backend; un tipo que no se conoce se rotula «Suspensión». */
export function diasInhabilesDeAgenda(rows: AgendaClaseDto[]): DiaInhabil[] {
  const dias = new Map<string, DiaInhabil>()
  for (const r of rows) {
    if (!r.dia_inhabil || dias.has(dia(r.fecha))) continue
    const tipo = TIPOS_INHABIL.includes(r.dia_inhabil_tipo ?? "") ? (r.dia_inhabil_tipo as TipoDiaInhabil) : "SUSPENSION"
    dias.set(dia(r.fecha), { fecha: dia(r.fecha), jornada: null, tipo, motivo: r.dia_inhabil_motivo ?? null })
  }
  return [...dias.values()]
}

/** Tope del backend para una consulta de la agenda (más de 62 días responde 400). */
export const MAX_DIAS_AGENDA = 62

/** Recorta `hasta` para que el rango no pase de `MAX_DIAS_AGENDA` días: la vista Mes más larga son 42. */
export function acotarRangoAgenda(desde: string, hasta: string): { desde: string; hasta: string } {
  const tope = sumarDias(desde, MAX_DIAS_AGENDA - 1)
  return { desde, hasta: hasta > tope ? tope : hasta }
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
