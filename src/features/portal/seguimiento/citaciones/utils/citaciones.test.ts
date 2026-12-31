import { describe, expect, it } from "vitest"

import type { Citacion } from "@/features/portal/seguimiento/citaciones/api/types"
import { citacionPorConfirmar, textoCitacionPorConfirmar } from "@/features/portal/seguimiento/citaciones/utils/citaciones"

const cita = (parcial: Partial<Citacion>): Citacion => ({
  id: 1,
  fechaHora: "2027-05-15T07:00:00",
  lugar: "Coordinación, sede IE Central",
  motivo: "",
  estado: "PROGRAMADA",
  puedeConfirmar: true,
  ...parcial,
})

describe("citacionPorConfirmar", () => {
  const antes = new Date("2027-05-01T00:00:00")

  it("toma la Programada más próxima", () => {
    const c = citacionPorConfirmar(
      [
        cita({ id: 1, fechaHora: "2027-06-01T08:00:00" }),
        cita({ id: 2, fechaHora: "2027-05-15T07:00:00" }),
        cita({ id: 3, estado: "ASISTIO" }),
      ],
      antes,
    )
    expect(c?.id).toBe(2)
  })
  it("ignora las que no puede confirmar", () =>
    expect(
      citacionPorConfirmar([cita({ puedeConfirmar: false }), cita({ estado: "CONFIRMADA" })], antes),
    ).toBeUndefined())
  it("ignora las que ya pasaron", () =>
    expect(citacionPorConfirmar([cita({})], new Date("2027-05-15T08:00:00"))).toBeUndefined())
})

describe("textoCitacionPorConfirmar", () => {
  it("fecha, hora y el lugar sin la sede", () =>
    expect(textoCitacionPorConfirmar(cita({}))).toBe(
      "Tiene una citación por confirmar: 15/05/2027, 7:00 a. m., Coordinación.",
    ))
})
