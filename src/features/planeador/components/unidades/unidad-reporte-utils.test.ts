import { describe, expect, it } from "vitest"

import { capitalizar, pluralRotuloTexto, textoItemsCumplidos, textoRegistrados, unirRotulosPlurales } from "./unidad-reporte-utils"

describe("unidad-reporte-utils", () => {
  it("une los plurales con e/y", () => {
    expect(unirRotulosPlurales("Propósito", "Imprescindible")).toBe("Propósitos e imprescindibles")
    expect(unirRotulosPlurales("Enunciado", "Evidencia")).toBe("Enunciados y evidencias")
  })
  it("pluraliza en minúscula", () => {
    expect(pluralRotuloTexto("Experiencia de aprendizaje")).toBe("experiencias de aprendizaje")
  })
  it("capitaliza", () => {
    expect(capitalizar("área")).toBe("Área")
    expect(capitalizar("")).toBe("")
  })
  it("ítems cumplidos de la lista de cotejo", () => {
    expect(textoItemsCumplidos(9, 10)).toBe("9 de 10")
    expect(textoItemsCumplidos(0, 10)).toBe("0 de 10")
    expect(textoItemsCumplidos(null, null)).toBe("—")
  })
  it("registrados", () => {
    expect(textoRegistrados(3, 9)).toBe("Registrados: 3 de 9")
    expect(textoRegistrados(null, null)).toBe("Registrados: 0")
  })
})
