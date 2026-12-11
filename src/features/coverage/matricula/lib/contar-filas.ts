/**
 * Filas de datos (sin el encabezado) de un archivo de importación, leídas en el navegador para
 * mostrar «412 KB · 318 filas» antes de validar (C.1.IMP.2a). `null` si no se pudo leer.
 */
export async function contarFilas(archivo: File): Promise<number | null> {
  try {
    if (/\.(csv|txt)$/i.test(archivo.name)) return contarLineas(await archivo.text())
    if (/\.xlsx$/i.test(archivo.name)) {
      const hoja = await leerDelZip(new Uint8Array(await archivo.arrayBuffer()), "xl/worksheets/sheet1.xml")
      return hoja == null ? null : contarFilasHoja(hoja)
    }
  } catch {
    return null
  }
  return null
}

function contarLineas(texto: string) {
  const lineas = texto.split(/\r?\n/).filter((l) => l.replace(/[;,\t\s"]/g, "") !== "")
  return Math.max(0, lineas.length - 1)
}

function contarFilasHoja(xml: string) {
  const filas = xml.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) ?? []
  return Math.max(0, filas.filter((f) => /<(v|t)>[^<]/.test(f)).length - 1)
}

/** Lee un archivo de un ZIP (guardado o con deflate) a partir del directorio central. */
async function leerDelZip(bytes: Uint8Array, nombre: string): Promise<string | null> {
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let fin = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (vista.getUint32(i, true) === 0x06054b50) {
      fin = i
      break
    }
  }
  if (fin < 0) return null
  const entradas = vista.getUint16(fin + 10, true)
  let p = vista.getUint32(fin + 16, true)
  const decoder = new TextDecoder()
  for (let n = 0; n < entradas && vista.getUint32(p, true) === 0x02014b50; n++) {
    const metodo = vista.getUint16(p + 10, true)
    const comprimido = vista.getUint32(p + 20, true)
    const largoNombre = vista.getUint16(p + 28, true)
    const largoExtra = vista.getUint16(p + 30, true)
    const largoComentario = vista.getUint16(p + 32, true)
    const local = vista.getUint32(p + 42, true)
    if (decoder.decode(bytes.subarray(p + 46, p + 46 + largoNombre)) === nombre) {
      const inicio = local + 30 + vista.getUint16(local + 26, true) + vista.getUint16(local + 28, true)
      const datos = bytes.slice(inicio, inicio + comprimido)
      if (metodo === 0) return decoder.decode(datos)
      if (metodo !== 8) return null
      const flujo = new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"))
      return await new Response(flujo).text()
    }
    p += 46 + largoNombre + largoExtra + largoComentario
  }
  return null
}
