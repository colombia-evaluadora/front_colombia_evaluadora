import { describe, expect, it } from "vitest"

import { pesoLibreSin, pesoPorGrupo } from "./unidad-peso"

const fila = (grupo: string, ponderacion: number, esRefuerzo = false) => ({ grupo, ponderacion, esRefuerzo })

describe("peso por grupo (Regla 29)", () => {
  const filas = [fila("6A", 60), fila("6A", 40), fila("6B", 100), fila("6A", 30, true)]

  it("suma cada grupo por separado y no cuenta el refuerzo", () => {
    expect(Object.fromEntries(pesoPorGrupo(filas))).toEqual({ "6A": 100, "6B": 100 })
  })

  it("calcula lo libre del grupo sin la actividad", () => {
    expect(pesoLibreSin(pesoPorGrupo(filas), filas[1])).toBe(40)
  })
})
