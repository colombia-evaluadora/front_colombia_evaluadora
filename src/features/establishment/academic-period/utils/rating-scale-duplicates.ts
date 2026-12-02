export interface RatingScaleNameFields {
  nombre: string
  abreviacion: string
}

export type RatingScaleDuplicateField = "nombre" | "abreviacion"

export function findDuplicateRatingScale<T extends RatingScaleNameFields>(
  candidate: RatingScaleNameFields,
  scales: T[],
  exclude?: (scale: T) => boolean,
): { field: RatingScaleDuplicateField; scale: T } | undefined {
  const nombre = candidate.nombre.trim().toUpperCase()
  const abreviacion = candidate.abreviacion.trim().toUpperCase()
  for (const scale of scales) {
    if (exclude?.(scale)) continue
    if (nombre && scale.nombre.trim().toUpperCase() === nombre) {
      return { field: "nombre", scale }
    }
    if (abreviacion && scale.abreviacion.trim().toUpperCase() === abreviacion) {
      return { field: "abreviacion", scale }
    }
  }
  return undefined
}

export interface RatingScaleRangeFields {
  notaMinima: number
  notaMaxima: number
}

export function findOverlappingRatingScale<T extends RatingScaleRangeFields>(
  candidate: RatingScaleRangeFields,
  scales: T[],
): T | undefined {
  return scales.find(
    (scale) =>
      candidate.notaMinima <= scale.notaMaxima && scale.notaMinima <= candidate.notaMaxima,
  )
}
