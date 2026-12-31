/** Matrícula Cursando del estudiante en otro establecimiento. */
export interface CursandoOtroEstablecimiento {
  institucion: string
  anio: string
}

/** Año de una etiqueta de período («2026 · Anual · Ciclo 1»). */
export const anioDePeriodo = (etiqueta: string) => etiqueta.split(" · ")[0].trim()

/** SOL.1: el retiro solo se pide para el mismo año; pasar de colegio al año siguiente no deja Retirado al estudiante. */
export function matriculaPorRetirar(otras: CursandoOtroEstablecimiento[], anio: string) {
  return otras.find((m) => m.anio === anio) ?? null
}
