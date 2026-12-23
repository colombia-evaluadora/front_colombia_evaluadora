import { describe, expect, it } from "vitest"

import {
  fechaCompleta,
  formatoNota,
  resultadoConRecuperacion,
  rotuloCierre,
  rotuloPeriodo,
} from "@/features/portal/academico/utils/fechas"

describe("rotuloCierre", () => {
  const hoy = "2027-05-12"
  it("cierra hoy", () => expect(rotuloCierre("2027-05-03", "2027-05-12", hoy)).toBe("Cierra hoy, 12/05"))
  it("cierra otro día", () => expect(rotuloCierre("2027-05-05", "2027-05-14", hoy)).toBe("Cierra el 14/05"))
  it("aún no empieza", () => expect(rotuloCierre("2027-05-17", "2027-05-21", hoy)).toBe("Del 17/05 al 21/05"))
})

describe("formatos", () => {
  it("período con fechas", () =>
    expect(rotuloPeriodo({ nombre: "Período 1", desde: "2027-01-18", hasta: "2027-04-02" })).toBe(
      "Período 1 · 18/01 al 02/04/2027",
    ))
  it("fecha completa", () => expect(fechaCompleta("2027-05-11T00:00:00Z")).toBe("11/05/2027"))
  it("nota con coma", () => expect(formatoNota(8.4, 1)).toBe("8,4"))
  it("nota con recuperación", () =>
    expect(resultadoConRecuperacion({ resultado: 6, resultadoOriginal: 4.5 }, 1)).toBe("4,5 / 6,0"))
  it("nota sin recuperación", () =>
    expect(resultadoConRecuperacion({ resultado: 9.5, resultadoOriginal: null }, 1)).toBe("9,5"))
})
