import { describe, expect, it } from "vitest"

import {
  adaptacionNueva,
  errorArchivoAdaptacion,
  esUrlValida,
  mensajeRegistroAplicacion,
} from "./adaptacion-formulario"

describe("adaptacion-formulario", () => {
  it("valida tipo y tamaño del archivo", () => {
    expect(errorArchivoAdaptacion({ type: "text/plain", size: 1 })).toContain("Formato no permitido")
    expect(errorArchivoAdaptacion({ type: "application/pdf", size: 11 * 1024 * 1024 })).toContain("10 MB")
    expect(errorArchivoAdaptacion({ type: "application/pdf", size: 1024 })).toBeNull()
  })

  it("acepta solo http y https", () => {
    expect(esUrlValida("https://a.co")).toBe(true)
    expect(esUrlValida("http://a.co")).toBe(true)
    expect(esUrlValida("ftp://a.co")).toBe(false)
    expect(esUrlValida("nada")).toBe(false)
  })

  it("crea la adaptación nueva con el tipo predeterminado", () => {
    expect(adaptacionNueva("Otro")).toMatchObject({ tipo: "Otro", estudiantesIds: [], versionModificada: "no" })
  })

  it("arma el aviso de registros de aplicación", () => {
    expect(mensajeRegistroAplicacion(0, "X", [], [])).toBeNull()
    const msg = mensajeRegistroAplicacion(
      1,
      "Otro",
      [{ matriculaId: 7, estado: "Aplicada", fecha: "2026-03-05" }],
      [{ id: 7, nombre: "Ana" }],
    )
    expect(msg).toContain("Adaptación 2 · Otro")
    expect(msg).toContain("Ana (Aplicada, 05/03/2026)")
  })
})
