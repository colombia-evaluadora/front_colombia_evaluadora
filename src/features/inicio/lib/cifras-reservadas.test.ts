import { describe, expect, it } from "vitest"

import { cifrasReservadas } from "@/features/inicio/lib/cifras-reservadas"

const series = ["Tipo I", "Tipo II", "Tipo III"].map((nombre, i) => ({ id: `s${i}`, nombre, tono: i }))

describe("cifrasReservadas", () => {
  it("nombra solo las series ocultas de cada semana", () => {
    const valores = [
      [3, null, null],
      [2, 0, 7],
      [1, null, 6],
    ]
    expect(
      cifrasReservadas({ categorias: ["Semana 1", "Semana 2", "Semana 3"], series, valores, etiquetas: ["menos de 5", null, "menos de 5"] }),
    ).toEqual(["Semana 1: Tipo II y Tipo III menos de 5", "Semana 3: Tipo II menos de 5"])
  })

  it("un null sin etiqueta no es una reserva", () => {
    expect(cifrasReservadas({ categorias: ["Semana 1"], series, valores: [[1, null, 0]], etiquetas: null })).toEqual([])
  })
})
