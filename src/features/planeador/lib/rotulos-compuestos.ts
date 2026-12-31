/** Máximo que admite el reporte por encabezado de columna. */
const MAX_ENCABEZADO = 60

/**
 * Un solo rótulo para lo que reúne varios referentes («Todos los niveles»): «Actividad / Experiencia».
 * `undefined` si ninguno lo declara.
 */
export function rotuloCompuesto(rotulos: (string | null | undefined)[]): string | undefined {
  const unicos = [...new Set(rotulos.map((r) => r?.trim()).filter(Boolean))]
  return unicos.length ? unicos.join(" / ").slice(0, MAX_ENCABEZADO) : undefined
}
