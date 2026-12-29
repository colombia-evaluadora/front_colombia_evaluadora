import { describe, expect, it } from "vitest"

import { filtraPorGradoYArea, opcionesDeSecuencias } from "./filtros-secuencia"

const u = (gradoId: number, grado: string, asignaturaId: number, asignatura: string) => ({
  gradoId,
  grado,
  asignaturaId,
  asignatura,
})

describe("filtros del listado de secuencias", () => {
  const filas = [u(2, "Sexto", 10, "Ciencias"), u(1, "Quinto", 11, "Arte"), u(2, "Sexto", 11, "Arte")]

  it("ofrece cada grado y área una vez, por nombre", () => {
    expect(opcionesDeSecuencias(filas)).toEqual({
      grados: [{ value: 1, label: "Quinto" }, { value: 2, label: "Sexto" }],
      areas: [{ value: 11, label: "Arte" }, { value: 10, label: "Ciencias" }],
    })
  })

  it("filtra por grado y área", () => {
    expect(filtraPorGradoYArea(filas, { grado: 2, asignatura: 11 })).toEqual([filas[2]])
  })
})
