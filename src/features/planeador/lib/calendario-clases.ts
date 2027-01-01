import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"

export type EstadoClase = "registrada" | "pendiente"

export interface ResumenDia {
  total: number
  pendientes: number
  registradas: number
}

/** Una clase futura no lleva estado; «pendiente» es solo de hoy o de días anteriores sin sesión registrada. */
export function estadoDeClase(sesion: SesionCalendario, hoy: string): EstadoClase | null {
  if (sesion.estado_sesion === "REGISTRADA") return "registrada"
  if (sesion.estado_sesion === "PENDIENTE" && sesion.fecha <= hoy) return "pendiente"
  return null
}

export function clasesPendientes(sesiones: SesionCalendario[], hoy: string): SesionCalendario[] {
  return sesiones.filter((s) => estadoDeClase(s, hoy) === "pendiente")
}

function porHora(a: SesionCalendario, b: SesionCalendario): number {
  return (a.hora_inicio ?? "").localeCompare(b.hora_inicio ?? "") || a.grupo.localeCompare(b.grupo)
}

/** Clases agrupadas por día (`yyyy-MM-dd`), ordenadas por hora dentro de cada día. */
export function clasesPorDia(sesiones: SesionCalendario[]): Map<string, SesionCalendario[]> {
  const mapa = new Map<string, SesionCalendario[]>()
  for (const sesion of sesiones) {
    const lista = mapa.get(sesion.fecha)
    if (lista) lista.push(sesion)
    else mapa.set(sesion.fecha, [sesion])
  }
  for (const lista of mapa.values()) lista.sort(porHora)
  return mapa
}

/** Días que se pueden elegir para crear: tienen alguna clase y no son inhábiles. */
export function diasConClase(sesiones: SesionCalendario[], inhabiles: ReadonlyMap<string, unknown>): Set<string> {
  return new Set(sesiones.map((s) => s.fecha).filter((fecha) => !inhabiles.has(fecha)))
}

/** A.2.CAL.3: solo las clases del nivel elegido (sus pares grado:área); sin pares, todas. */
export function clasesDelNivel(
  sesiones: SesionCalendario[],
  pares: { gradoId: number; asignaturaId: number | null }[] | undefined,
  gradoDeGrupo: ReadonlyMap<number, number>,
): SesionCalendario[] {
  if (!pares) return sesiones
  return sesiones.filter((s) => {
    const grado = gradoDeGrupo.get(s.fk_grupo)
    return pares.some(
      (p) => (grado == null || p.gradoId === grado) && (p.asignaturaId == null || p.asignaturaId === s.fk_asignatura),
    )
  })
}

/** Con varias sedes, un día solo se marca inhábil si lo es en todas: en las demás hay clase. */
export function inhabilesEnTodas<T extends { fecha: string }>(porSede: T[][]): T[] {
  if (porSede.length <= 1) return porSede[0] ?? []
  const fechas = porSede.map((dias) => new Set(dias.map((d) => d.fecha)))
  return porSede[0].filter((d) => fechas.every((f) => f.has(d.fecha)))
}

export function resumenDeDia(clases: SesionCalendario[], hoy: string): ResumenDia {
  let pendientes = 0
  let registradas = 0
  for (const clase of clases) {
    const estado = estadoDeClase(clase, hoy)
    if (estado === "pendiente") pendientes += 1
    else if (estado === "registrada") registradas += 1
  }
  return { total: clases.length, pendientes, registradas }
}

/** «6-A» como siempre en el Planeador; la agenda del seguimiento trae el rótulo del backend ya armado («6A»). */
export function etiquetaGrupoClase(clase: Pick<SesionCalendario, "grado" | "grupo" | "grado_grupo">): string {
  return clase.grado_grupo || `${clase.grado}-${clase.grupo}`
}

/** «07:00» de `2026-12-02T07:00:00.000Z`; se lee el texto, no `new Date()` (pasaría a 02:00 en Colombia). */
export function horaCorta(hora: string | null, sinCero = false): string {
  const partes = hora?.match(/(\d{1,2}):(\d{2})/)
  if (!partes) return ""
  return `${sinCero ? String(Number(partes[1])) : partes[1].padStart(2, "0")}:${partes[2]}`
}
