import { describe, expect, it } from "vitest"

import { contieneDatosPersonales } from "@/features/auth/lib/datos-personales"

describe("contieneDatosPersonales", () => {
  it("detecta el documento", () => {
    expect(contieneDatosPersonales("Clave79111222x", "79111222", [])).toBe(true)
  })
  it("compara nombres sin tildes ni mayúsculas", () => {
    expect(contieneDatosPersonales("miGOMEZ2026", undefined, ["Ana Ruiz Gómez"])).toBe(true)
  })
  it("ignora partes de menos de 3 letras", () => {
    expect(contieneDatosPersonales("de1234abc", undefined, ["Ana de la Rosa"])).toBe(false)
  })
  it("sin coincidencias", () => {
    expect(contieneDatosPersonales("Segura2026", "79111222", ["Ana Ruiz"])).toBe(false)
  })
})
