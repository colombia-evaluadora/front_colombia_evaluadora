import { fechaCompleta } from "@/features/portal/academico/utils/fechas"

/** «15/05/2027», o «—» si no hay fecha. */
export const fechaOGuion = (fecha: string | null | undefined) => (fecha ? fechaCompleta(fecha) : "—")

/** «7:00 a. m.» de `2027-05-15T07:00:00` (se lee el texto: sin conversión de zona). */
export function horaCorta(fechaHora: string | null | undefined) {
  const hora = /[T ](\d{2}):(\d{2})/.exec(fechaHora ?? "")
  if (!hora) return ""
  const h = Number(hora[1])
  return `${h % 12 === 0 ? 12 : h % 12}:${hora[2]} ${h < 12 ? "a. m." : "p. m."}`
}

/** «15/05/2027, 7:00 a. m.». */
export function fechaYHora(fechaHora: string) {
  const hora = horaCorta(fechaHora)
  return hora ? `${fechaCompleta(fechaHora)}, ${hora}` : fechaCompleta(fechaHora)
}

export const primerNombre = (nombre: string) => nombre.trim().split(/\s+/)[0] ?? nombre
