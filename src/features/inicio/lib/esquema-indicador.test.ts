import { describe, expect, it } from "vitest"

import { esquema } from "@/features/inicio/lib/esquema-indicador"

const valido = (codigo: string, medio: string, alto: string) =>
  esquema({ plazo: null, umbrales: true }, codigo).safeParse({ plazo: "", medio, alto }).success

describe("umbrales de la tarjeta", () => {
  it("convivencia por tipo usa los límites de su parámetro", () => {
    expect(valido("GE_CONVIVENCIA_TIPO", "0", "10")).toBe(false)
    expect(valido("GE_CONVIVENCIA_TIPO", "0,1", "0,2")).toBe(true)
    expect(valido("GE_CONVIVENCIA_TIPO", "99,9", "100")).toBe(true)
    expect(valido("GE_CONVIVENCIA_TIPO", "", "")).toBe(true)
  })
  it("las demás siguen de 0 a 100", () => {
    expect(valido("OTRA", "0", "100")).toBe(true)
  })
})
