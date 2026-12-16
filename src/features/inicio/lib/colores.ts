import type { LecturaCifra, SerieGrafica, ValoracionBarra, ValorNivel } from "@/features/inicio/api/types/inicio"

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

/** Color de una serie: por su tipo de valoración si lo tiene; si no, por su posición en el orden fijo. */
export function colorSerie(serie: SerieGrafica, series: SerieGrafica[]) {
  if (serie.tipo) {
    const delTipo = series.filter((s) => s.tipo === serie.tipo)
    const i = delTipo.indexOf(serie)
    if (serie.tipo === "APROBATORIA") return APROBATORIAS[Math.min(i, APROBATORIAS.length - 1)]
    // La no aprobatoria más lejana del aprobado (la última) va en rojo; las anteriores, en naranja.
    return i === delTipo.length - 1 ? NO_APROBATORIAS[1] : NO_APROBATORIAS[0]
  }
  return SERIES[(Math.max(1, serie.tono) - 1) % SERIES.length]
}

/**
 * Color de la barra por su valoración. La no aprobatoria va en rojo; las aprobatorias, de la mejor a la peor según el
 * valor más alto en que aparecen.
 */
export function colorValoracion(i: number, valoraciones: (ValoracionBarra | null)[], valores: (number | null)[]) {
  const v = valoraciones[i]
  if (!v) return null
  if (v.tipo === "NO_APROBATORIA") return NO_APROBATORIAS[1]
  const nombres = valoraciones
    .map((x, j) => ({ x, valor: valores[j] ?? 0 }))
    .filter(({ x }) => x?.tipo === "APROBATORIA")
    .sort((a, b) => b.valor - a.valor)
    .map(({ x }) => x!.nombre)
  return APROBATORIAS[Math.min([...new Set(nombres)].indexOf(v.nombre), APROBATORIAS.length - 1)]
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
