import { describe, expect, it } from "vitest"

import { celdasReservadas, reservarFila, textoReserva } from "@/features/evaluacion-desempeno/lib/consolidado"

describe("celdasReservadas", () => {
  it("no reserva nada si todas las celdas alcanzan el grupo mínimo", () => {
    expect(celdasReservadas({ sobresaliente: 5, satisfactorio: 12, no_satisfactorio: 7 }, 5)).toEqual([])
  })

  it("reserva las celdas con menos evaluaciones que el grupo mínimo, también el 0", () => {
    expect(celdasReservadas({ sobresaliente: 3, satisfactorio: 7, no_satisfactorio: 0 }, 5)).toEqual([
      { celda: "sobresaliente", motivo: "GRUPO_MINIMO" },
      { celda: "no_satisfactorio", motivo: "GRUPO_MINIMO" },
    ])
  })

  it("con una sola celda reservada, reserva también la más pequeña de las demás (el total la dejaría deducir)", () => {
    expect(celdasReservadas({ sobresaliente: 8, satisfactorio: 20, no_satisfactorio: 2 }, 5)).toEqual([
      { celda: "sobresaliente", motivo: "DEDUCIBLE" },
      { celda: "no_satisfactorio", motivo: "GRUPO_MINIMO" },
    ])
  })

  it("si las demás empatan, la deducible es la primera en el orden de la escala", () => {
    expect(celdasReservadas({ sobresaliente: 9, satisfactorio: 9, no_satisfactorio: 1 }, 5)).toContainEqual({
      celda: "sobresaliente",
      motivo: "DEDUCIBLE",
    })
  })

  it("un grupo con menos evaluaciones que el mínimo queda reservado entero", () => {
    expect(celdasReservadas({ sobresaliente: 1, satisfactorio: 3, no_satisfactorio: 0 }, 5).map((r) => r.celda)).toEqual([
      "sobresaliente",
      "satisfactorio",
      "no_satisfactorio",
    ])
  })

  it("usa el grupo mínimo de la Configuración (de 3 a 20)", () => {
    const conteos = { sobresaliente: 4, satisfactorio: 10, no_satisfactorio: 6 }
    expect(celdasReservadas(conteos, 3)).toEqual([])
    expect(celdasReservadas(conteos, 5)).toEqual([
      { celda: "sobresaliente", motivo: "GRUPO_MINIMO" },
      { celda: "no_satisfactorio", motivo: "DEDUCIBLE" },
    ])
    expect(celdasReservadas(conteos, 20).length).toBe(3)
  })

  it("sin grupo mínimo válido usa 5", () => {
    expect(celdasReservadas({ sobresaliente: 4, satisfactorio: 4, no_satisfactorio: 6 }, 0).map((r) => r.celda)).toEqual(["sobresaliente", "satisfactorio"])
  })
})

describe("reservarFila", () => {
  it("deja en null las celdas reservadas y conserva las demás", () => {
    expect(reservarFila({ sobresaliente: 3, satisfactorio: 7, no_satisfactorio: 1 }, 5)).toEqual({
      valores: { sobresaliente: null, satisfactorio: 7, no_satisfactorio: null },
      reservadas: [
        { celda: "sobresaliente", motivo: "GRUPO_MINIMO" },
        { celda: "no_satisfactorio", motivo: "GRUPO_MINIMO" },
      ],
    })
  })
})

describe("textoReserva", () => {
  it("explica cada motivo con el grupo mínimo", () => {
    expect(textoReserva("GRUPO_MINIMO", 5)).toContain("menos de 5 evaluaciones")
    expect(textoReserva("DEDUCIBLE", 5)).toContain("deducir")
  })
})
