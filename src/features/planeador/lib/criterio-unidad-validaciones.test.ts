import { describe, expect, it } from "vitest"

import {
  CRITERIO_UNIDAD_MAX,
  validarCriterioUnidad,
  validarIndicador,
} from "@/features/planeador/lib/criterio-unidad-validaciones"

describe("validarCriterioUnidad", () => {
  it("exige texto", () => {
    expect(validarCriterioUnidad("")).toBe("El criterio es obligatorio")
    expect(validarCriterioUnidad("   ")).toBe("El criterio es obligatorio")
  })

  it("no restringe la puntuación de un juicio (§4)", () => {
    expect(validarIndicador("Explica y justifica, con ejemplos (50 %).")).toBeUndefined()
  })

  it("respeta el largo máximo", () => {
    expect(validarCriterioUnidad("a".repeat(CRITERIO_UNIDAD_MAX))).toBeUndefined()
    expect(validarCriterioUnidad("a".repeat(CRITERIO_UNIDAD_MAX + 1))).toMatch(/máximo/)
  })
})
