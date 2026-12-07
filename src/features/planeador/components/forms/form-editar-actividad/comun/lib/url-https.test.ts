import { describe, expect, it } from "vitest"

import { errorDeUrlHttps } from "./url-https"

describe("errorDeUrlHttps", () => {
  it("exige valor", () => {
    expect(errorDeUrlHttps("   ")).toBe("Este campo es obligatorio.")
  })

  it("valida la longitud", () => {
    expect(errorDeUrlHttps("https://a.c")).toBe("El enlace debe tener entre 12 y 2048 caracteres.")
    expect(errorDeUrlHttps(`https://a.co/${"x".repeat(2048)}`)).toContain("entre 12 y 2048")
  })

  it("exige https", () => {
    expect(errorDeUrlHttps("http://ejemplo.com/a")).toBe("El enlace debe empezar con https://.")
    expect(errorDeUrlHttps("sin protocolo ni nada")).toBe("El enlace no es una URL válida.")
  })

  it("acepta una URL https válida", () => {
    expect(errorDeUrlHttps(" https://ejemplo.com/a ")).toBeUndefined()
  })
})
