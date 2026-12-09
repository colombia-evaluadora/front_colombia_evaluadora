import { describe, expect, it } from "vitest"

import { abreviarEstadoMatricula } from "@/features/planeador/lib/estado-matricula"

describe("abreviarEstadoMatricula", () => {
  it.each([
    ["Retirado", "Ret"],
    ["PROMOVIDO", "Pro"],
    ["Aprobado", "Apr"],
    ["Reprobado", "Rep"],
    ["Graduado", "Gra"],
    ["Reubicado", "Reu"],
    ["  retirado ", "Ret"],
  ])("%s -> %s", (estado, esperado) => {
    expect(abreviarEstadoMatricula(estado)).toBe(esperado)
  })

  it("cae a las tres primeras letras si no lo conoce", () => {
    expect(abreviarEstadoMatricula("Suspendido")).toBe("Sus")
  })

  it("devuelve null sin estado", () => {
    expect(abreviarEstadoMatricula(null)).toBeNull()
    expect(abreviarEstadoMatricula("  ")).toBeNull()
  })
})
