import { describe, expect, it } from "vitest"

import { rutaAjustada, validarResolver } from "@/features/gestion-estudiantil/prevencion/utils/formularios-gestion"

const HOY = new Date(2026, 11, 22)

describe("validarResolver", () => {
  it("exige una fecha entre la activación de la alerta y hoy", () => {
    expect(validarResolver(undefined, "2026-12-10", HOY)).toBeDefined()
    expect(validarResolver(new Date(2026, 11, 9), "2026-12-10", HOY)).toMatch(/anterior a la activación/)
    expect(validarResolver(new Date(2026, 11, 23), "2026-12-10", HOY)).toMatch(/posterior a hoy/)
  })
  it("acepta el mismo día de la activación y, sin activación conocida, solo mira hoy", () => {
    expect(validarResolver(new Date(2026, 11, 10), "2026-12-10", HOY)).toBeUndefined()
    expect(validarResolver(new Date(2026, 11, 1), null, HOY)).toBeUndefined()
  })
})

describe("rutaAjustada", () => {
  it("solo hay ajuste si la fecha elegida difiere de la propuesta", () => {
    expect(rutaAjustada({ esperada: new Date(2026, 11, 18) }, "2026-12-18")).toBe(false)
    expect(rutaAjustada({ esperada: new Date(2026, 11, 21) }, "2026-12-18")).toBe(true)
  })
})
