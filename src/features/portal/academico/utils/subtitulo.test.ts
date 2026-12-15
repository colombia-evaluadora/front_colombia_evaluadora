import { describe, expect, it } from "vitest"

import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { subtituloEstudiante } from "@/features/portal/academico/utils/subtitulo"

const contexto = {
  estudiante: "Ana Ruiz Gómez",
  establecimiento: "IE Central",
  grado: "Sexto",
  grupo: "6°A",
  jornada: "Mañana",
  anio: 2027,
} as ContextoAcademico

describe("subtituloEstudiante", () => {
  it("el acudiente ve el nombre", () =>
    expect(subtituloEstudiante(contexto, true)).toBe("Ana Ruiz Gómez · IE Central · Sexto · 6°A · Mañana · 2027"))
  it("el estudiante no", () =>
    expect(subtituloEstudiante(contexto, false)).toBe("IE Central · Sexto · 6°A · Mañana · 2027"))
})
