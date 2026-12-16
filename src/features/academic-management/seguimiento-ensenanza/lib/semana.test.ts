import { describe, expect, it } from "vitest"

import { fechaEscrita, rangoEfectivo, semanaEnCurso } from "@/features/academic-management/seguimiento-ensenanza/lib/semana"

describe("semanaEnCurso", () => {
  it("va de lunes a domingo desde un miércoles", () => {
    expect(semanaEnCurso(new Date(2027, 2, 10))).toEqual({ desde: "2027-03-08", hasta: "2027-03-14" })
  })

  it("el domingo cuenta como último día de su semana", () => {
    expect(semanaEnCurso(new Date(2027, 2, 14))).toEqual({ desde: "2027-03-08", hasta: "2027-03-14" })
  })

  it("el lunes abre su semana y cruza el fin de mes", () => {
    expect(semanaEnCurso(new Date(2027, 2, 29))).toEqual({ desde: "2027-03-29", hasta: "2027-04-04" })
  })
})

describe("rangoEfectivo", () => {
  const hoy = new Date(2027, 2, 10)

  it("sin fechas usa la semana en curso", () => {
    expect(rangoEfectivo("", "", hoy)).toEqual({ desde: "2027-03-08", hasta: "2027-03-14" })
  })

  it("respeta un rango completo", () => {
    expect(rangoEfectivo("2027-02-01", "2027-02-28", hoy)).toEqual({ desde: "2027-02-01", hasta: "2027-02-28" })
  })

  it("con una sola fecha el rango es ese día", () => {
    expect(rangoEfectivo("2027-02-01", "", hoy)).toEqual({ desde: "2027-02-01", hasta: "2027-02-01" })
    expect(rangoEfectivo("", "2027-02-05", hoy)).toEqual({ desde: "2027-02-05", hasta: "2027-02-05" })
  })
})

describe("fechaEscrita", () => {
  it("convierte dd/mm/aaaa", () => {
    expect(fechaEscrita("08/03/2027")).toBe("2027-03-08")
    expect(fechaEscrita("8/3/2027")).toBe("2027-03-08")
  })

  it("rechaza lo que no es una fecha real", () => {
    expect(fechaEscrita("31/02/2027")).toBeUndefined()
    expect(fechaEscrita("2027-03-08")).toBeUndefined()
    expect(fechaEscrita("08/03")).toBeUndefined()
  })
})
