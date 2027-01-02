import { describe, expect, it } from "vitest"

import { toIngresosFilters } from "@/features/administration/ingresos/api/query/use-ingresos-query"
import { avisoSinRegistro, describirAlcance } from "@/features/administration/ingresos/lib/alcance"

const SIN_FILTROS = { q: "", estado: "", rol: "", establecimiento: "" } as const
const ROLES = [{ codigo: "CEVAL-DOCENTE", nombre: "Responsable de enseñanza" }]

describe("describirAlcance", () => {
  it("sin filtros habla de todos los usuarios", () => {
    expect(describirAlcance(SIN_FILTROS, ROLES, undefined)).toBe("Todos los usuarios")
  })

  it("nombra el estado, el establecimiento y el rol elegidos", () => {
    expect(describirAlcance({ ...SIN_FILTROS, estado: "NUNCA", rol: "CEVAL-DOCENTE", establecimiento: "1" }, ROLES, "IE Central")).toBe(
      "Nunca han ingresado · Establecimiento: IE Central · Rol: Responsable de enseñanza",
    )
  })
})

describe("avisoSinRegistro", () => {
  it("concuerda en singular y plural", () => {
    expect(avisoSinRegistro(1)).toMatch(/^1 usuario aparece/)
    expect(avisoSinRegistro(1200)).toMatch(/^1\.200 usuarios aparecen/)
  })
})

describe("toIngresosFilters", () => {
  it("no manda vacíos ni búsquedas de menos de tres letras", () => {
    expect(JSON.parse(JSON.stringify(toIngresosFilters({ ...SIN_FILTROS, q: "an" })))).toEqual({})
    expect(toIngresosFilters({ ...SIN_FILTROS, q: " ana " }).BUSQUEDA).toBe("ana")
  })
})
