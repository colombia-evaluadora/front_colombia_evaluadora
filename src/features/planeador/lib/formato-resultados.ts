/** Nota con un decimal y coma: 8 -> «8,0». */
export function formatoNotaUnDecimal(valor: number): string {
  return valor.toFixed(1).replace(".", ",")
}

/** Peso legible de un archivo: 655360 -> «640 KB». */
export function formatoPeso(bytes: number | null | undefined): string {
  if (bytes == null) return ""
  if (bytes < 1024) return `${bytes} B`
  const unidades = ["KB", "MB", "GB"]
  const indice = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)) - 1, unidades.length - 1)
  const valor = bytes / 1024 ** (indice + 1)
  const texto = valor >= 10 || Number.isInteger(valor) ? String(Math.round(valor)) : valor.toFixed(1).replace(".", ",")
  return `${texto} ${unidades[indice]}`
}
