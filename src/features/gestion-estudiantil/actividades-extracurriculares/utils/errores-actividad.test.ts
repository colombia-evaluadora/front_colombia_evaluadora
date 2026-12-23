import { describe, expect, it } from "vitest"

import { campoDelError, mensajeCupoCompleto } from "./errores-actividad"

describe("errores-actividad", () => {
  it("reconoce el cupo completo", () => {
    const m = "La actividad Club tiene su cupo completo (25 estudiantes)."
    expect(mensajeCupoCompleto(m)).toBe(m)
    expect(mensajeCupoCompleto("La actividad está inactiva.")).toBeNull()
  })
  it("reconoce el nombre repetido", () => {
    const m = "Ya existe la actividad Club en este Período Académico"
    expect(campoDelError(m)).toBe("nombre")
    expect(campoDelError("otro")).toBeNull()
    expect(campoDelError("La actividad ya terminó y sus participantes quedaron en Finalizó: no se puede extender su fecha de fin")).toBe("fin")
    expect(
      campoDelError("La actividad Club ya tiene sesiones registradas: su tipo no puede cambiar hacia ni desde Servicio social"),
    ).toBe("tipo")
    expect(campoDelError("No se puede agregar la entidad externa: la actividad Club tiene sesiones sin soporte")).toBe("entidad")
  })
})
