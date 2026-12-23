import { describe, expect, it } from "vitest"

import { fechaOGuion, fechaYHora, horaCorta, primerNombre } from "@/features/portal/seguimiento/utils/fechas"

describe("horaCorta", () => {
  it("mañana", () => expect(horaCorta("2027-05-15T07:00:00")).toBe("7:00 a. m."))
  it("tarde", () => expect(horaCorta("2027-05-15 15:30:00")).toBe("3:30 p. m."))
  it("mediodía y medianoche", () => {
    expect(horaCorta("2027-05-15T12:00:00")).toBe("12:00 p. m.")
    expect(horaCorta("2027-05-15T00:05:00")).toBe("12:05 a. m.")
  })
  it("sin hora", () => expect(horaCorta("2027-05-15")).toBe(""))
})

describe("formatos", () => {
  it("fecha y hora", () => expect(fechaYHora("2027-05-15T07:00:00")).toBe("15/05/2027, 7:00 a. m."))
  it("solo fecha", () => expect(fechaYHora("2027-05-15")).toBe("15/05/2027"))
  it("sin fecha", () => expect(fechaOGuion(null)).toBe("—"))
  it("primer nombre", () => expect(primerNombre("Juliana Mejía Ríos")).toBe("Juliana"))
})
