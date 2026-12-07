import {
  capitalizar,
  conArticulo,
  concordancia,
  deConArticulo,
  pronombre,
  plural,
  todosLos,
  type RotulosReferente,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"

export const formatoPeso = (n: number) =>
  n.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Literales de la spec (Bloque 5) con los rótulos del referente vigente. */
export function mensajePesoMayorQueCero(r: RotulosReferente): string {
  return `El peso debe ser mayor que 0 %. Si ${conArticulo(r.actividad)} no cuenta para la nota, márque${pronombre(r.actividad)} como no sumativ${concordancia(r.actividad)}.`
}

export function mensajePromediar(r: RotulosReferente): string {
  return `Con Promediar, ${todosLos(r.actividad)} pesan igual: no se asigna peso ni puntaje.`
}

export function mensajePesoExcedido(r: RotulosReferente, disponible: number): string {
  return `El peso supera el 100% ${deConArticulo(r.unidad)}. Peso disponible: ${formatoPeso(Math.max(disponible, 0))}%.`
}

export function mensajeSumaPuntajes(r: RotulosReferente): string {
  return `${capitalizar(conArticulo(r.unidad))} suma los puntajes de sus ${plural(r.actividad)}.`
}

export function mensajePesoDisponible(r: RotulosReferente, disponible: number): string {
  return `Peso disponible en ${conArticulo(r.unidad)}: ${formatoPeso(Math.max(disponible, 0))}%`
}
