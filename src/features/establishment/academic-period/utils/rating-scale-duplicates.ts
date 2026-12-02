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

/** "No aprobatoria" (o "Debilidad" en catálogos viejos) por el nombre del tipo. */
export function isNonApprovingType(label: string | undefined): boolean {
  const t = (label ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toUpperCase()
  return /^(NO[ _]|DEBILIDAD)/.test(t)
}

/**
 * Regla 113: ordenadas por Nota mínimo, las No aprobatorias van juntas abajo y
 * las Aprobatorias juntas arriba. Devuelve el mensaje si la valoración, con su
 * tipo y rango, queda alternada con las demás del nivel.
 */
export function alternatingTypeMessage(
  candidate: { nombre: string; notaMinima: number; nonApproving: boolean },
  others: { notaMinima: number; nonApproving: boolean }[],
): string | undefined {
  const { nombre, notaMinima, nonApproving } = candidate
  if (nonApproving && others.some((o) => !o.nonApproving && o.notaMinima < notaMinima)) {
    return `${nombre} no puede ser No aprobatoria: queda entre valoraciones Aprobatorias. Las No aprobatorias van juntas en el extremo bajo de la escala.`
  }
  if (!nonApproving && others.some((o) => o.nonApproving && o.notaMinima > notaMinima)) {
    return `${nombre} no puede ser Aprobatoria: queda entre valoraciones No aprobatorias. Las Aprobatorias van juntas en el extremo alto de la escala.`
  }
  return undefined
}
