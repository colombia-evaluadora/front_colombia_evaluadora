import { describe, expect, it } from "vitest"

import { formatoEstadoMatricula } from "@/features/academic-management/reports/utils/estado-matricula"

describe("formatoEstadoMatricula", () => {
  it.each([
    ["Retirado", "(Ret)"],
    ["Promovido", "(Pro)"],
    ["Aprobado", "(Apr)"],
    ["Reprobado", "(Rep)"],
    ["Graduado", "(Gra)"],
    ["Reubicado", "(Reu)"],
  ])("%s -> %s", (estado, esperado) => {
    expect(formatoEstadoMatricula(estado)).toBe(esperado)
  })

  it("Cursando y vacío no llevan marca", () => {
    expect(formatoEstadoMatricula("Cursando")).toBeNull()
    expect(formatoEstadoMatricula(null)).toBeNull()
    expect(formatoEstadoMatricula("  ")).toBeNull()
  })
})
