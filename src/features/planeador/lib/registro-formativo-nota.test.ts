import { describe, expect, it } from "vitest"

import { textoNotaAnterior } from "./registro-formativo"

describe("textoNotaAnterior", () => {
  it("une el porcentaje y el desempeño", () => {
    expect(textoNotaAnterior(55, "Bajo")).toBe("55 % · Bajo")
  })
  it("usa coma decimal y admite que falte el desempeño", () => {
    expect(textoNotaAnterior(80.5, null)).toBe("80,5 %")
  })
  it("sin nota no muestra nada, aunque haya desempeño", () => {
    expect(textoNotaAnterior(null, "Bajo")).toBeNull()
  })
})
