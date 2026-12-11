import { describe, expect, it } from "vitest"

import { contarFilas } from "@/features/coverage/matricula/lib/contar-filas"
import { crearXlsx } from "@/features/coverage/matricula/lib/xlsx-simple"

describe("contarFilas", () => {
  it("cuenta las filas de datos de un .csv o .txt, sin encabezado ni renglones vacíos", async () => {
    expect(await contarFilas(new File(["DOC;NOMBRE\r\n1;Ana\r\n2;Luis\r\n;\r\n"], "a.csv"))).toBe(2)
    expect(await contarFilas(new File(["DOC;NOMBRE\n1;Ana\n"], "simat.txt"))).toBe(1)
  })

  it("lee la primera hoja de un .xlsx", async () => {
    const xlsx = crearXlsx([["DOC", "NOMBRE"], ["1", "Ana"], ["2", "Luis"], ["3", "Eva"]])
    expect(await contarFilas(new File([xlsx], "a.xlsx"))).toBe(3)
  })

  it("devuelve null si no lo puede leer", async () => {
    expect(await contarFilas(new File(["no es un zip"], "a.xlsx"))).toBeNull()
    expect(await contarFilas(new File(["x"], "a.pdf"))).toBeNull()
  })
})
