import { AxiosError } from "axios"
import { describe, expect, it } from "vitest"

import { comunicadoNoDisponible, fechaCompleta, fechaCorta, lineaParaEstudiantes } from "./comunicados"

const conEstado = (status: number) => new AxiosError("x", "ERR", undefined, undefined, { status } as never)

describe("comunicados del portal", () => {
  it("410, 404 y 403 son contenido no disponible; un 500 no", () => {
    expect(comunicadoNoDisponible(conEstado(410))).toBe(true)
    expect(comunicadoNoDisponible(conEstado(404))).toBe(true)
    expect(comunicadoNoDisponible(conEstado(403))).toBe(true)
    expect(comunicadoNoDisponible(conEstado(500))).toBe(false)
    expect(comunicadoNoDisponible(new Error("x"))).toBe(false)
  })

  it("formatea fechas día/mes", () => {
    expect(fechaCorta("2027-05-20T15:00:00")).toBe("20/05")
    expect(fechaCompleta("2027-05-20T15:00:00")).toBe("20/05/2027")
  })

  it("redacta la línea Para el estudiante", () => {
    expect(lineaParaEstudiantes(["Andrés Moreno Silva (6°A)"])).toEqual({
      etiqueta: "Para el estudiante",
      valor: "Andrés Moreno Silva (6°A)",
    })
    expect(lineaParaEstudiantes(["A (6°A)", "B (7°B)"])).toEqual({
      etiqueta: "Para los estudiantes",
      valor: "A (6°A), B (7°B)",
    })
    expect(lineaParaEstudiantes([])).toBeNull()
    expect(lineaParaEstudiantes(undefined)).toBeNull()
  })
})
