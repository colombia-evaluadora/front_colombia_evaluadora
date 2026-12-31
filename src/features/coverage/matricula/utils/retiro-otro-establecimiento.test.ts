import { expect, it } from "vitest"

import { anioDePeriodo, matriculaPorRetirar } from "@/features/coverage/matricula/utils/retiro-otro-establecimiento"

const otras = [
  { institucion: "IE Sur", anio: "2027" },
  { institucion: "IE Central", anio: "2026" },
]

it("pide el retiro donde cursa el mismo año, aunque no sea su matrícula más reciente", () => {
  expect(matriculaPorRetirar(otras, "2026")?.institucion).toBe("IE Central")
})

it("no pide el retiro si cursa otro año", () => {
  expect(matriculaPorRetirar([otras[1]], "2027")).toBeNull()
})

it("lee el año de las etiquetas del formulario y del servidor", () => {
  expect(anioDePeriodo("2027 · Trimestral · Ciclo 1")).toBe("2027")
  expect(anioDePeriodo("2026 · 2026 - M")).toBe("2026")
})
