import { describe, expect, it } from "vitest"

import { crearXlsx } from "@/features/coverage/matricula/lib/xlsx-simple"

describe("crearXlsx", () => {
  it("arma un ZIP con las cinco partes del libro y el texto de las celdas", async () => {
    const blob = crearXlsx([
      ["NUMERO DE DOCUMENTO", "JORNADA"],
      ["007", "MAÑANA & TARDE"],
    ])
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const vista = new DataView(bytes.buffer)
    expect(vista.getUint32(0, true)).toBe(0x04034b50)
    expect(vista.getUint16(bytes.length - 22 + 10, true)).toBe(5)

    const texto = new TextDecoder().decode(bytes)
    expect(texto).toContain("xl/worksheets/sheet1.xml")
    expect(texto).toContain('<c r="A2" t="inlineStr"><is><t>007</t></is></c>')
    expect(texto).toContain("MAÑANA &amp; TARDE")
  })
})
