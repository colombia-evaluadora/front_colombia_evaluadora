import { describe, expect, it } from "vitest"

import {
  horasQueFaltan,
  porcentajeServicio,
  textoAvisoServicio,
  textoEstrategia,
  textoHoras,
} from "@/features/portal/seguimiento/actividades/utils/servicio-social"

const servicio = { horas: 60, horasRequeridas: 80, estado: "EN_CURSO" as const, gradosTexto: "Décimo y Undécimo" }

describe("servicio social", () => {
  it("porcentaje", () => expect(porcentajeServicio(servicio)).toBe(75))
  it("porcentaje no pasa de 100", () => expect(porcentajeServicio({ horas: 90, horasRequeridas: 80 })).toBe(100))
  it("sin horas requeridas", () => expect(porcentajeServicio({ horas: 5, horasRequeridas: 0 })).toBe(0))
  it("horas que faltan", () => expect(horasQueFaltan(servicio)).toBe(20))
  it("texto de las horas", () => expect(textoHoras(servicio)).toBe("60 de 80 h · Décimo y Undécimo"))
})

describe("textoAvisoServicio", () => {
  it("plural", () =>
    expect(textoAvisoServicio("Juliana Mejía", { horasFaltan: 20, finAnio: "2027-11-30" })).toBe(
      "A Juliana le faltan 20 horas de servicio social. El año escolar termina el 30/11/2027.",
    ))
  it("singular", () =>
    expect(textoAvisoServicio("Juliana Mejía", { horasFaltan: 1, finAnio: "2027-11-30" })).toContain("le falta 1 hora de"))
})

describe("textoEstrategia", () => {
  it("vigente", () =>
    expect(textoEstrategia({ nombre: "Alimentación escolar", fechaIngreso: "2027-02-01", fechaSalida: null })).toBe(
      "Alimentación escolar · desde 01/02/2027",
    ))
  it("con salida", () =>
    expect(
      textoEstrategia({ nombre: "Tutorías", fechaIngreso: "2027-02-01", fechaSalida: "2027-04-01" }),
    ).toBe("Tutorías · desde 01/02/2027 · hasta 01/04/2027"))
})
