import { describe, expect, it } from "vitest"

import { errorEnlace } from "@/features/comunicaciones/espacios/api/query/use-externos-espacio"

const docs = { herramienta: "DOCUMENTOS" as const, proveedor: "Google Docs", dominios: ["docs.google.com"], urlCrear: null }

describe("errorEnlace", () => {
  it("exige el enlace y https", () => {
    expect(errorEnlace("  ", docs)).toBe("Pegue el enlace del recurso.")
    expect(errorEnlace("no es url", docs)).toBe("El enlace no es válido.")
    expect(errorEnlace("http://docs.google.com/d/1", docs)).toBe("El enlace debe empezar por https://.")
  })
  it("acepta el dominio del proveedor y sus subdominios", () => {
    expect(errorEnlace("https://docs.google.com/d/1", docs)).toBeUndefined()
    expect(errorEnlace("https://a.docs.google.com/d/1", docs)).toBeUndefined()
  })
  it("rechaza otro dominio aunque lo contenga en la ruta", () => {
    expect(errorEnlace("https://evil.com/docs.google.com", docs)).toBe(
      "El enlace no es de Google Docs, el servicio que su establecimiento configuró.",
    )
    expect(errorEnlace("https://xdocs.google.com/d", docs)).toBeDefined()
  })
})
