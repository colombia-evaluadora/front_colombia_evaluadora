import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"

export interface BarraCalendario {
  actividad: ActividadCalendario
  /** Columna (0 = primer día de `dias`) donde empieza y donde termina la barra, ambas incluidas. */
  colInicio: number
  colFin: number
  carril: number
  continuaAntes: boolean
  continuaDespues: boolean
}

/**
 * Barras de una fila de días en carriles que no se solapan: cada actividad se recorta a las columnas visibles
 * y va al primer carril cuyo último ocupante ya terminó. Las que más cubren van primero para que no queden huecos.
 */
export function barrasDeSemana(actividades: ActividadCalendario[], dias: string[]): BarraCalendario[] {
  if (dias.length === 0) return []
  const primero = dias[0]
  const ultimo = dias[dias.length - 1]
  const vistas = new Set<number>()
  const recortadas: Omit<BarraCalendario, "carril">[] = []
  for (const actividad of actividades) {
    if (vistas.has(actividad.id)) continue
    vistas.add(actividad.id)
    if (actividad.fechaInicio > ultimo || actividad.fechaCierre < primero) continue
    const colInicio = dias.findIndex((d) => d >= actividad.fechaInicio)
    const colFin = dias.findLastIndex((d) => d <= actividad.fechaCierre)
    if (colInicio === -1 || colFin === -1 || colFin < colInicio) continue
    recortadas.push({
      actividad,
      colInicio,
      colFin,
      continuaAntes: actividad.fechaInicio < primero,
      continuaDespues: actividad.fechaCierre > ultimo,
    })
  }
  recortadas.sort(
    (a, b) => a.colInicio - b.colInicio || b.colFin - a.colFin || a.actividad.id - b.actividad.id,
  )
  const finDeCarril: number[] = []
  return recortadas.map((barra) => {
    let carril = finDeCarril.findIndex((fin) => fin < barra.colInicio)
    if (carril === -1) carril = finDeCarril.length
    finDeCarril[carril] = barra.colFin
    return { ...barra, carril }
  })
}

export function cantidadDeCarriles(barras: BarraCalendario[]): number {
  return barras.reduce((max, b) => Math.max(max, b.carril + 1), 0)
}
