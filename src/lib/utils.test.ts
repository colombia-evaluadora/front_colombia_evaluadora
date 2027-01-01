import { describe, expect, it } from "vitest"

import { nombrePropio } from "@/lib/utils"

describe("nombrePropio", () => {
  it.each([
    ["Hernando Suárez Pinto", "Hernando Suárez Pinto"],
    ["HERNANDO SUÁREZ PINTO", "Hernando Suárez Pinto"],
    ["IE Central", "IE Central"],
    ["IE SAN JOSÉ DE LA MONTAÑA", "IE San José de la Montaña"],
    ["I.E. EL ROSAL", "I.E. el Rosal"],
    ["BOGOTÁ D.C.", "Bogotá D.C."],
    ["", ""],
  ])("%s → %s", (entrada, salida) => {
    expect(nombrePropio(entrada)).toBe(salida)
  })
})
