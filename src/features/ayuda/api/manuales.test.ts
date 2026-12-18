import { describe, expect, it } from "vitest"

import { parseManualesAyuda } from "@/features/ayuda/api/manuales"
import { ayudaActualizadaMock, manualesAyudaMock } from "@/mocks/db/ayuda"

describe("parseManualesAyuda", () => {
  it("arma los módulos desde {rows:[{resultado}]} del back", () => {
    const r = parseManualesAyuda({ rows: [{ resultado: { manuales: manualesAyudaMock, actualizada: ayudaActualizadaMock } }] })
    expect(r.modulos.map((m) => m.slug)).toEqual(["primeros-pasos", "cobertura-educativa", "bitacora"])
    expect(r.modulos.at(-1)?.sinManual).toBe(true)
    expect(r.actualizada).toBe("2026-12-18")
  })

  it("acepta el resultado como texto JSON y tolera respuestas vacías", () => {
    const r = parseManualesAyuda({ rows: [{ resultado: JSON.stringify({ manuales: [], actualizada: null }) }] })
    expect(r).toEqual({ modulos: [], actualizada: null })
    expect(parseManualesAyuda(null)).toEqual({ modulos: [], actualizada: null })
  })
})
