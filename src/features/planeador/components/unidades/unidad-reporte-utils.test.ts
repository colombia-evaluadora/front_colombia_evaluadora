import { describe, expect, it } from "vitest"

import { capitalizar, pluralRotuloTexto, textoCriterio, textoItemsCumplidos, textoRegistrados, unirRotulosPlurales } from "./unidad-reporte-utils"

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
  it("criterio de la rúbrica: nivel y puntaje", () => {
    expect(textoCriterio({ nivel: "Alto", puntaje: 30 })).toBe("Alto · 30")
    expect(textoCriterio({ nivel: "Medio", puntaje: 2.5 })).toBe("Medio · 2,5")
    expect(textoCriterio({ nivel: "Bajo", puntaje: 0 })).toBe("Bajo · 0")
    expect(textoCriterio({ nivel: null, puntaje: null })).toBe("—")
    expect(textoCriterio(undefined)).toBe("—")
  })
  it("registrados", () => {
    expect(textoRegistrados(3, 9)).toBe("Registrados: 3 de 9")
    expect(textoRegistrados(null, null)).toBe("Registrados: 0")
  })
})
