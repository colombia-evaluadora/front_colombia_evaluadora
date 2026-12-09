import { parseLocalDate, toDateOnly } from "@/features/academic-management/commons/utils/fechas"

export type VistaCalendario = "semana" | "mes"

export const DIAS_SEMANA_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const

export interface RangoFechas {
  desde: string
  hasta: string
}

export interface MesAnio {
  anio: number
  mes: number
}

function fechaLocal(fecha: string): Date {
  return parseLocalDate(fecha) ?? new Date()
}

export function sumarDias(fecha: string, dias: number): string {
  const d = fechaLocal(fecha)
  d.setDate(d.getDate() + dias)
  return toDateOnly(d)
}

export function lunesDe(fecha: string): string {
  const d = fechaLocal(fecha)
  return sumarDias(fecha, -((d.getDay() + 6) % 7))
}

/** Lunes a viernes de la semana de `ancla`. */
export function diasHabilesDeSemana(ancla: string): string[] {
  const lunes = lunesDe(ancla)
  return Array.from({ length: 5 }, (_, i) => sumarDias(lunes, i))
}

/** Filas de 7 días (lunes a domingo) que cubren el mes de `ancla`. */
export function semanasDelMes(ancla: string): string[][] {
  const d = fechaLocal(ancla)
  const primero = toDateOnly(new Date(d.getFullYear(), d.getMonth(), 1))
  const ultimo = toDateOnly(new Date(d.getFullYear(), d.getMonth() + 1, 0))
  const semanas: string[][] = []
  for (let lunes = lunesDe(primero); lunes <= ultimo; lunes = sumarDias(lunes, 7)) {
    semanas.push(Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)))
  }
  return semanas
}

export function rangoVisible(vista: VistaCalendario, ancla: string): RangoFechas {
  if (vista === "semana") {
    const dias = diasHabilesDeSemana(ancla)
    return { desde: dias[0], hasta: dias[dias.length - 1] }
  }
  const semanas = semanasDelMes(ancla)
  return { desde: semanas[0][0], hasta: semanas[semanas.length - 1][6] }
}

/** Meses que toca la cuadrícula visible: la semana puede cruzar dos y la grilla del mes incluye días de los vecinos. */
export function mesesVisibles(vista: VistaCalendario, ancla: string): MesAnio[] {
  const { desde, hasta } = rangoVisible(vista, ancla)
  const claves = new Set(diasEntre(desde, hasta).map((fecha) => fecha.slice(0, 7)))
  return [...claves].map((clave) => ({ anio: Number(clave.slice(0, 4)), mes: Number(clave.slice(5, 7)) }))
}

/** Días `yyyy-MM-dd` entre dos fechas, sin importar el orden, ambas incluidas. */
export function diasEntre(a: string, b: string): string[] {
  const [desde, hasta] = a <= b ? [a, b] : [b, a]
  const dias: string[] = []
  for (let fecha = desde; fecha <= hasta; fecha = sumarDias(fecha, 1)) dias.push(fecha)
  return dias
}

export function moverAncla(vista: VistaCalendario, ancla: string, sentido: 1 | -1): string {
  if (vista === "semana") return sumarDias(ancla, 7 * sentido)
  const d = fechaLocal(ancla)
  return toDateOnly(new Date(d.getFullYear(), d.getMonth() + sentido, 1))
}

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
]

/** «8 – 12 de marzo de 2027» (semana) o «marzo de 2027» (mes). */
export function etiquetaRango(vista: VistaCalendario, ancla: string): string {
  if (vista === "mes") {
    const d = fechaLocal(ancla)
    return `${MESES[d.getMonth()]} de ${d.getFullYear()}`
  }
  const dias = diasHabilesDeSemana(ancla)
  const a = fechaLocal(dias[0])
  const b = fechaLocal(dias[dias.length - 1])
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} de ${MESES[b.getMonth()]} de ${b.getFullYear()}`
  return `${a.getDate()} de ${MESES[a.getMonth()]} – ${b.getDate()} de ${MESES[b.getMonth()]} de ${b.getFullYear()}`
}

export function numeroDeDia(fecha: string): number {
  return fechaLocal(fecha).getDate()
}

/** Ancla que deja visible un periodo: hoy si cae dentro, si no su inicio. */
export function anclaParaPeriodo(inicio: string, fin: string, hoy: string): string {
  if (hoy >= inicio && hoy <= fin) return hoy
  return hoy < inicio ? inicio : fin
}
