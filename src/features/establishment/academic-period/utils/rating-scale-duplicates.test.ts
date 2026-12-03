import { describe, expect, it } from "vitest"

import {
  alternatingTypeMessage,
  isNonApprovingType,
} from "@/features/establishment/academic-period/utils/rating-scale-duplicates"

const escala = [
  { notaMinima: 0, nonApproving: true },
  { notaMinima: 6, nonApproving: false },
  { notaMinima: 9, nonApproving: false },
]

describe("isNonApprovingType", () => {
  it("reconoce No aprobatoria y Debilidad", () => {
    expect(isNonApprovingType("No aprobatoria")).toBe(true)
    expect(isNonApprovingType("Debilidad")).toBe(true)
    expect(isNonApprovingType("Aprobatoria")).toBe(false)
    expect(isNonApprovingType(undefined)).toBe(false)
  })
})

describe("alternatingTypeMessage (Regla 113)", () => {
  it("acepta las No aprobatorias abajo y las Aprobatorias arriba", () => {
    expect(alternatingTypeMessage({ nombre: "Alto", notaMinima: 8, nonApproving: false }, escala)).toBeUndefined()
    expect(alternatingTypeMessage({ nombre: "Bajo II", notaMinima: 3, nonApproving: true }, escala.slice(1))).toBeUndefined()
  })

  it("rechaza una No aprobatoria por encima de una Aprobatoria", () => {
    expect(alternatingTypeMessage({ nombre: "Alto", notaMinima: 8, nonApproving: true }, escala)).toBe(
      "Alto no puede ser No aprobatoria: queda entre valoraciones Aprobatorias. Las No aprobatorias van juntas en el extremo bajo de la escala.",
    )
  })

  it("rechaza una Aprobatoria por debajo de una No aprobatoria", () => {
    const otras = [
      { notaMinima: 3, nonApproving: true },
      { notaMinima: 6, nonApproving: false },
    ]
    expect(alternatingTypeMessage({ nombre: "Muy bajo", notaMinima: 0, nonApproving: false }, otras)).toBe(
      "Muy bajo no puede ser Aprobatoria: queda entre valoraciones No aprobatorias. Las Aprobatorias van juntas en el extremo alto de la escala.",
    )
  })
})
