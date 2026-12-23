import { describe, expect, it } from "vitest"

import { perfilDePortal, perfilVeEstudiantes } from "@/features/portal/utils/perfil-portal"

describe("perfilDePortal", () => {
  it("usa el único perfil de la cuenta", () => {
    expect(perfilDePortal(["ESTUDIANTE"], null)).toBe("ESTUDIANTE")
    expect(perfilDePortal(["ACUDIENTE"], null)).toBe("ACUDIENTE")
  })

  it("con varios perfiles usa el elegido", () => {
    expect(perfilDePortal(["FUNCIONARIO", "ACUDIENTE"], "ACUDIENTE")).toBe("ACUDIENTE")
    expect(perfilDePortal(["FUNCIONARIO", "ACUDIENTE"], null)).toBeNull()
  })
})

describe("perfilVeEstudiantes", () => {
  it("acudiente y estudiante sí; funcionario no", () => {
    expect(perfilVeEstudiantes("ACUDIENTE")).toBe(true)
    expect(perfilVeEstudiantes("ESTUDIANTE")).toBe(true)
    expect(perfilVeEstudiantes("FUNCIONARIO")).toBe(false)
    expect(perfilVeEstudiantes(null)).toBe(false)
  })
})
