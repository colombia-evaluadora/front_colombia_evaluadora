import { describe, expect, it } from "vitest"

import { altaComplejidadFija } from "@/features/gestion-estudiantil/reintegracion/utils/alta-complejidad"

const caso = { alta_complejidad: true, estado: "DIAGNOSTICO", pendiente_validacion: false, validaciones: [] } as Parameters<
  typeof altaComplejidadFija
>[0]

describe("altaComplejidadFija", () => {
  it("se puede quitar si el caso no se ha enviado a validación", () => {
    expect(altaComplejidadFija(caso)).toBe(false)
  })
  it("queda fija pendiente de validación o devuelto por última vez", () => {
    expect(altaComplejidadFija({ ...caso, pendiente_validacion: true })).toBe(true)
    const devuelto = { decision: "DEVOLVER", fecha: "2026-12-02T10:00:00" } as const
    const validado = { decision: "VALIDAR", fecha: "2026-12-03T10:00:00" } as const
    expect(altaComplejidadFija({ ...caso, validaciones: [devuelto] })).toBe(true)
    expect(altaComplejidadFija({ ...caso, validaciones: [devuelto, validado] })).toBe(false)
  })
  it("solo aplica en Diagnóstico", () => {
    expect(altaComplejidadFija({ ...caso, estado: "INTERVENCION", pendiente_validacion: true })).toBe(false)
  })
})
