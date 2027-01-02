/** Aviso de una exportación terminada. Sin conteo (`NaN`), «Listado exportado…». */
export function textoExportado(filas: number, destino: string): string {
  if (!Number.isFinite(filas)) return `Listado exportado a ${destino}.`
  return filas === 1 ? `1 registro exportado a ${destino}.` : `${filas} registros exportados a ${destino}.`
}
