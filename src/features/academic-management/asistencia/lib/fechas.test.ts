import { describe, expect, it } from "vitest"

import { fechaConDia, mesesDesde } from "@/features/academic-management/asistencia/lib/fechas"

describe("fechaConDia", () => {
  it("antepone el día de la semana con mayúscula inicial", () => {
    expect(fechaConDia("2027-03-02")).toBe("Martes 02/03/2027")
  })
})

describe("mesesDesde", () => {
  const hoy = new Date(2027, 2, 15)

  it("va del mes de inicio al mes de hoy, en orden", () => {
    expect(mesesDesde("2027-01-18", hoy)).toEqual([
      { anio: 2027, mes: 1 },
      { anio: 2027, mes: 2 },
      { anio: 2027, mes: 3 },
    ])
  })

  it("cruza el cambio de año", () => {
    expect(mesesDesde("2026-12-01", hoy)).toEqual([
      { anio: 2026, mes: 12 },
      { anio: 2027, mes: 1 },
      { anio: 2027, mes: 2 },
      { anio: 2027, mes: 3 },
    ])
  })

  it("un período que empieza este mes pide solo este mes", () => {
    expect(mesesDesde("2027-03-01", hoy)).toEqual([{ anio: 2027, mes: 3 }])
  })

  it("un inicio posterior a hoy no deja la lista vacía", () => {
    expect(mesesDesde("2027-06-01", hoy)).toEqual([{ anio: 2027, mes: 3 }])
  })

  it("no pide más meses que el tope", () => {
    expect(mesesDesde("2020-01-01", hoy, 4)).toHaveLength(4)
  })
})
