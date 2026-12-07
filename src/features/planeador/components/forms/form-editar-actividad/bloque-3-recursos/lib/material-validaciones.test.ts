import { describe, expect, it } from "vitest"

import {
  errorArchivoMaterial,
  errorFuenteMaterial,
  errorNombreMaterial,
  extensionDe,
  formatBytes,
} from "./material-validaciones"

describe("material-validaciones", () => {
  it("formatea bytes y extrae la extensión", () => {
    expect(formatBytes(0)).toBe("0 B")
    expect(formatBytes(1536)).toBe("1.5 KB")
    expect(extensionDe("Informe.PDF")).toBe("pdf")
  })

  it("rechaza formato y tamaño del archivo", () => {
    expect(errorArchivoMaterial({ name: "a.exe", size: 1 })).toContain('Formato ".exe" no permitido')
    expect(errorArchivoMaterial({ name: "a.pdf", size: 21 * 1024 * 1024 })).toContain("20 MB")
    expect(errorArchivoMaterial({ name: "a.pdf", size: 1024 })).toBeNull()
  })

  it("valida el nombre de 4 a 100", () => {
    expect(errorNombreMaterial("  ")).toBe("Este campo es obligatorio.")
    expect(errorNombreMaterial("abc")).toContain("entre 4 y 100")
    expect(errorNombreMaterial("Guía")).toBeUndefined()
  })

  it("valida la fuente según el tipo", () => {
    const permitido = (url: string, dominios: string[]) => dominios.some((d) => url.includes(d))
    expect(errorFuenteMaterial(true, "", null, undefined, permitido)).toBe("Adjunte un archivo.")
    expect(errorFuenteMaterial(true, "blob:x", "malo", undefined, permitido)).toBe("malo")
    expect(errorFuenteMaterial(false, "http://x.com/abc", null, undefined, permitido)).toBe("El enlace debe empezar con https://.")
    expect(errorFuenteMaterial(false, "https://otro.com/abc", null, ["sitio.com"], permitido)).toContain("dominio")
    expect(errorFuenteMaterial(false, "https://sitio.com/abc", null, ["sitio.com"], permitido)).toBeUndefined()
  })
})
