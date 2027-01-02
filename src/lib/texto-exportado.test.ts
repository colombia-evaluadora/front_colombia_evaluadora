import { expect, it } from "vitest"

import { textoExportado } from "@/lib/texto-exportado"

it("concuerda con la cantidad y no inventa un conteo", () => {
  expect(textoExportado(1, "Excel")).toBe("1 registro exportado a Excel.")
  expect(textoExportado(42, "PDF")).toBe("42 registros exportados a PDF.")
  expect(textoExportado(Number.NaN, "Excel")).toBe("Listado exportado a Excel.")
})
