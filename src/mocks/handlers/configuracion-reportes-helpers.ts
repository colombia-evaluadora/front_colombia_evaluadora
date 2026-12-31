import { HttpResponse } from "msw"

export const rows = <T>(data: T[]) => HttpResponse.json({ rows: data, outParams: {} })
export const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })

export const sinTildes = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

/** Como query-service: un parámetro JSONB solo se lee si llega como texto; un objeto anidado llega vacío. */
export const jsonbDelCuerpo = <T>(valor: unknown): T | null => (typeof valor === "string" && valor !== "" ? (JSON.parse(valor) as T) : null)

/** Cuerpo de prueba con sus objetos y listas ya como texto. */
export const conJsonbEnTexto = (cuerpo: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(cuerpo).map(([clave, valor]) => [clave, valor != null && typeof valor === "object" ? JSON.stringify(valor) : valor]))

/** Parte un párrafo en líneas de hasta `ancho` caracteres para el PDF de ejemplo. */
const enLineas = (texto: string, ancho: number) =>
  texto.split(" ").reduce<string[]>((lineas, palabra) => {
    const ultima = lineas[lineas.length - 1]
    if (ultima != null && (ultima + " " + palabra).length <= ancho) lineas[lineas.length - 1] = `${ultima} ${palabra}`
    else lineas.push(palabra)
    return lineas
  }, [])

/** PDF de una página con contenido visible (encabezado, título, párrafos y firmas), como el que arma reporting-service. */
export function pdfDeEjemplo({ encabezado, titulo, parrafos, firmas }: { encabezado: string[]; titulo: string; parrafos: string[]; firmas: string[] }) {
  const limpio = (t: string) => t.replace(/[()\\]/g, (c) => `\\${c}`)
  const ops: string[] = []
  let y = 790
  const linea = (texto: string, tam: number, x = 56) => {
    ops.push(`BT /F1 ${tam} Tf ${x} ${y} Td (${limpio(texto)}) Tj ET`)
    y -= tam + 7
  }
  encabezado.forEach((t, i) => linea(t, i === 0 ? 13 : 9))
  y -= 24
  linea(titulo, 16, 200)
  y -= 16
  for (const p of parrafos) {
    enLineas(p, 88).forEach((l) => linea(l, 11))
    y -= 10
  }
  y = Math.min(y, 220) - 40
  firmas.forEach((f, i) => {
    const x = 56 + i * 180
    ops.push(`BT /F1 10 Tf ${x} ${y} Td (________________________) Tj ET`, `BT /F1 10 Tf ${x} ${y - 14} Td (${limpio(f)}) Tj ET`)
  })
  const contenido = ops.join("\n")
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ]
  let pdf = "%PDF-1.4\n"
  const offsets: number[] = []
  objetos.forEach((o, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  // Latin-1 para que las tildes salgan con WinAnsiEncoding.
  return Uint8Array.from(pdf, (c) => c.charCodeAt(0) & 0xff)
}
