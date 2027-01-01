/** Descripción de cada opción de Período del inicio (prototipo H.1.ADM.1i); el catálogo solo trae código y nombre. */
const DESCRIPCIONES: Record<string, string> = {
  VIGENTE: "El período en curso de cada período académico",
  ACUMULADO: "Todo cada período académico",
  PE1: "Posición 1 (PE1) de cada período académico",
}

export function descripcionPeriodo(codigo: string): string | undefined {
  const posicion = /^PE(\d+)$/.exec(codigo)?.[1]
  return DESCRIPCIONES[codigo] ?? (posicion ? `Posición ${posicion} (${codigo})` : undefined)
}
