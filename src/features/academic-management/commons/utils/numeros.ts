/** Un decimal con coma, como en la especificación: 70 → «70,0». */
export function formatoDecimal(valor: number | null | undefined): string {
  return valor == null ? "" : valor.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
