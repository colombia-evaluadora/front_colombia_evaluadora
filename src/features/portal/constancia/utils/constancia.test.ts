import { describe, expect, it } from "vitest"

import {
  DIRIGIDA_A_MAX,
  mensajeNoDisponible,
  validarDirigidaA,
} from "@/features/portal/constancia/utils/constancia"

describe("constancia de estudio", () => {
  it("cada motivo tiene su texto", () => {
    expect(mensajeNoDisponible("SIN_MATRICULA")).toBe("No hay una matrícula vigente para expedir la constancia.")
    expect(mensajeNoDisponible("NO_HABILITADA")).toBe("Su establecimiento no ofrece la constancia de estudio en el portal.")
    expect(mensajeNoDisponible("NIVEL")).toBe(
      "La constancia de estudio está disponible para el estudiante de Básica secundaria y Media.",
    )
  })

  it("Dirigida a es obligatorio y de hasta 150 caracteres", () => {
    expect(validarDirigidaA("  ")).toBeTruthy()
    expect(validarDirigidaA("A quien interese")).toBeNull()
    expect(validarDirigidaA("a".repeat(DIRIGIDA_A_MAX))).toBeNull()
    expect(validarDirigidaA("a".repeat(DIRIGIDA_A_MAX + 1))).toBeTruthy()
  })
})
