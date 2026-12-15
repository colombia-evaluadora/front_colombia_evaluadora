import type { LecturaCifra, SerieGrafica, ValorNivel } from "@/features/inicio/api/types/inicio"

/**
 * Orden de las series, con los colores del tema: azul primario, naranja, morado, verde (validado con el
 * validador de paletas en modo claro: banda de luminosidad, croma, daltonismo y contraste ≥ 3:1 sobre blanco). El
 * amarillo del tema queda fuera (1,8:1 sobre blanco) y el azul marino también (casi negro: las barras se veían
 * planas). Nada se informa solo con color: las series llevan su nombre en la leyenda, el texto emergente y la
 * tabla de Ampliar (Guía, Sección 23).
 */
const SERIES = ["var(--primary)", "var(--orange)", "var(--purple)", "var(--green)", "var(--red)", "var(--navy)"]

/** Valoraciones (Regla 46): fríos para las aprobatorias, de la mejor a la peor; cálidos para las no aprobatorias. */
const APROBATORIAS = ["var(--navy)", "var(--primary)", "var(--green)"]
const NO_APROBATORIAS = ["var(--orange)", "var(--red)"]

/**
 * Color de una valoración por su tipo y su posición dentro del tipo (0 = la mejor). La no aprobatoria más lejana
 * del aprobado (la última) va en rojo; las anteriores, en naranja.
 */
export function colorValoracion(tipo: "APROBATORIA" | "NO_APROBATORIA", posicion: number, cuantasDelTipo: number) {
  if (tipo === "APROBATORIA") return APROBATORIAS[Math.min(posicion, APROBATORIAS.length - 1)]
  return posicion >= cuantasDelTipo - 1 ? NO_APROBATORIAS[1] : NO_APROBATORIAS[0]
}

/** Color de una serie: por su tipo de valoración si lo tiene; si no, por su posición en el orden fijo. */
export function colorSerie(serie: SerieGrafica, series: SerieGrafica[]) {
  if (serie.tipo) {
    const delTipo = series.filter((s) => s.tipo === serie.tipo)
    return colorValoracion(serie.tipo, delTipo.indexOf(serie), delTipo.length)
  }
  return SERIES[(Math.max(1, serie.tono) - 1) % SERIES.length]
}

export type TonoNivel = "favorable" | "desfavorable" | "medio" | "neutro"

/**
 * Tono del nivel según la lectura (23/11/2026): con «Mayor es mejor» Alto es favorable (frío) y Bajo
 * desfavorable (cálido); con «Mayor es peor», al revés; Medio siempre ámbar; «Sin juicio», una sola gama.
 */
export function tonoNivel(valor: ValorNivel, lectura: LecturaCifra): TonoNivel {
  if (lectura === "SIN_JUICIO") return "neutro"
  if (valor === "MEDIO") return "medio"
  const alto = valor === "ALTO"
  return (lectura === "MAYOR_MEJOR") === alto ? "favorable" : "desfavorable"
}

/** Clases literales (Tailwind no ve clases armadas). */
export const CLASE_NIVEL: Record<TonoNivel, { texto: string; relleno: string }> = {
  favorable: { texto: "text-blue", relleno: "bg-blue" },
  desfavorable: { texto: "text-red", relleno: "bg-red" },
  medio: { texto: "text-yellow", relleno: "bg-yellow" },
  neutro: { texto: "text-navy", relleno: "bg-navy" },
}

/** Tono de la variación frente al período anterior: favorable, desfavorable o sin juicio. */
export function tonoVariacion(valor: number, lectura: LecturaCifra): "favorable" | "desfavorable" | "neutro" {
  if (lectura === "SIN_JUICIO" || valor === 0) return "neutro"
  return (valor > 0) === (lectura === "MAYOR_MEJOR") ? "favorable" : "desfavorable"
}
