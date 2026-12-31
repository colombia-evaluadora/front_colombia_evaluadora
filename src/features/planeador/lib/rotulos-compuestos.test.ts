import { describe, expect, it } from "vitest"

import { formaCalculoConRotulo } from "@/features/planeador/lib/metodo-calculo-info"
import { rotuloCompuesto } from "@/features/planeador/lib/rotulos-compuestos"

describe("rotuloCompuesto", () => {
  it("une los distintos y omite vacíos", () => {
    expect(rotuloCompuesto(["Actividad", "Experiencia", "Actividad", null])).toBe("Actividad / Experiencia")
    expect(rotuloCompuesto([undefined, ""])).toBeUndefined()
    expect(rotuloCompuesto(["a".repeat(80)])).toHaveLength(60)
  })
})

describe("formaCalculoConRotulo", () => {
  it.each([
    ["Promediar Actividades o descriptores", "Promediar momentos"],
    ["Ponderar Actividades o Descriptores", "Ponderar momentos"],
    ["Sumatoria de Actividades", "Sumatoria de momentos"],
  ])("%s → %s", (catalogo, esperado) => {
    expect(formaCalculoConRotulo(catalogo, "Momento")).toBe(esperado)
  })

  it("sin forma de cálculo no inventa una", () => {
    expect(formaCalculoConRotulo(undefined, "Momento")).toBeUndefined()
  })
})
