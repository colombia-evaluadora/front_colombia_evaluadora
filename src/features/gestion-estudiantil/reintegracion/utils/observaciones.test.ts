import { describe, expect, it } from "vitest"

import { resincronizarTexto } from "@/features/gestion-estudiantil/reintegracion/utils/observaciones"

describe("resincronizarTexto", () => {
  it("adopta el valor nuevo si no se había tocado", () => {
    expect(resincronizarTexto("antes", "antes", "después")).toBe("después")
  })
  it("conserva lo que se está escribiendo", () => {
    expect(resincronizarTexto("antes y algo", "antes", "después")).toBe("antes y algo")
  })
  it("tras guardar, toma el valor recortado", () => {
    expect(resincronizarTexto("nuevo  ", "antes", "nuevo")).toBe("nuevo")
  })
})
