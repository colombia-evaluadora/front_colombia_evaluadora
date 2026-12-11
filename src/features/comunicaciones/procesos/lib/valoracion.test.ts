import { describe, expect, it } from "vitest"

import { formatoTotal, redondear2, totalValoracion } from "@/features/comunicaciones/procesos/lib/valoracion"

const criterios = [
  { nombre: "Impacto", descriptor: "Alcance", puntajeMaximo: 10, peso: 70 },
  { nombre: "Viabilidad", descriptor: "Recursos", puntajeMaximo: 5, peso: 30 },
]

describe("totalValoracion", () => {
  it("pondera cada puntaje por su máximo y su peso", () => {
    expect(totalValoracion([8, 3], criterios)).toBe(74)
    expect(totalValoracion(["10", "5"], criterios)).toBe(100)
  })

  it("no calcula mientras falte un puntaje o el puntaje máximo", () => {
    expect(totalValoracion([8, ""], criterios)).toBeNull()
    expect(totalValoracion([8], criterios)).toBeNull()
    expect(totalValoracion([1, 1], [{ ...criterios[0], puntajeMaximo: null }, criterios[1]])).toBeNull()
  })

  it("redondea a dos decimales con redondeo matemático", () => {
    // 1/3 × 100 = 33,333…
    expect(totalValoracion([1], [{ nombre: "Único", puntajeMaximo: 3, peso: 100 }])).toBe(33.33)
    expect(redondear2(1.005)).toBe(1.01)
    expect(redondear2(2.675)).toBe(2.68)
  })
})

describe("formatoTotal", () => {
  it("usa coma decimal y dos decimales", () => {
    expect(formatoTotal(74.5)).toBe("74,50")
    expect(formatoTotal(null)).toBe("—")
  })
})
