import { describe, expect, it } from "vitest"

import { diasDeArrastre, rangoDeArrastre } from "@/features/planeador/lib/calendario-arrastre"
import { diasEntre, mesesVisibles } from "@/features/planeador/lib/calendario-fechas"

const conClase = new Set(["2026-12-01", "2026-12-02", "2026-12-04"])

describe("arrastre del calendario", () => {
  it("marca solo días con clase y da igual el sentido", () => {
    expect(diasDeArrastre("2026-12-01", "2026-12-04", conClase)).toEqual(["2026-12-01", "2026-12-02", "2026-12-04"])
    expect(rangoDeArrastre("2026-12-04", "2026-12-01", conClase)).toEqual({ desde: "2026-12-01", hasta: "2026-12-04" })
  })

  it("un día suelto es su propio rango y sin días con clase no hay rango", () => {
    expect(rangoDeArrastre("2026-12-02", "2026-12-02", conClase)).toEqual({ desde: "2026-12-02", hasta: "2026-12-02" })
    expect(rangoDeArrastre("2026-12-05", "2026-12-06", conClase)).toBeNull()
  })

  it("diasEntre incluye ambos extremos", () => {
    expect(diasEntre("2026-12-31", "2027-01-01")).toEqual(["2026-12-31", "2027-01-01"])
  })
})

describe("meses de la cuadrícula visible", () => {
  it("el mes incluye los meses vecinos que asoman en la grilla", () => {
    expect(mesesVisibles("mes", "2026-12-15")).toEqual([
      { anio: 2026, mes: 11 },
      { anio: 2026, mes: 12 },
      { anio: 2027, mes: 1 },
    ])
  })

  it("la semana que cruza de mes pide los dos", () => {
    expect(mesesVisibles("semana", "2026-12-01")).toEqual([
      { anio: 2026, mes: 11 },
      { anio: 2026, mes: 12 },
    ])
  })
})
