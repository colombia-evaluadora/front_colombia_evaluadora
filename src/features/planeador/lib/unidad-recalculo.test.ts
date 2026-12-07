import { describe, expect, it } from "vitest"

import { avisoRecalculo, intervaloRecalculo, INTERVALO_RECALCULO_MS } from "@/features/planeador/lib/unidad-recalculo"

describe("unidad-recalculo", () => {
  it("refresca cada 3 s solo mientras recalcula", () => {
    expect(intervaloRecalculo(true)).toBe(INTERVALO_RECALCULO_MS)
    expect(intervaloRecalculo(false)).toBe(false)
    expect(intervaloRecalculo(undefined)).toBe(false)
  })

  it("arma el aviso con el rótulo en plural y la forma de cálculo", () => {
    expect(avisoRecalculo("Experiencia", "Ponderado")).toBe(
      "Se están recalculando los pesos de las experiencias porque la forma de cálculo cambió a Ponderado. Esta pestaña queda en solo lectura hasta que termine.",
    )
  })
})
