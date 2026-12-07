import { describe, expect, it } from "vitest"

import { DURACION_MAX, duracionMaxima, semanaDe } from "./semana-cronograma"

describe("semana-cronograma", () => {
  it("cuenta la semana desde el inicio del calendario", () => {
    const inicio = new Date(2026, 1, 2)
    expect(semanaDe("2026-02-02", inicio)).toBe(1)
    expect(semanaDe("2026-02-08", inicio)).toBe(1)
    expect(semanaDe("2026-02-09", inicio)).toBe(2)
    expect(semanaDe("2026-02-09", null)).toBeNull()
    expect(semanaDe("", inicio)).toBeNull()
  })

  it("acota la duración por el tope de la unidad y el general", () => {
    expect(duracionMaxima(undefined, undefined)).toBe(DURACION_MAX)
    expect(duracionMaxima({ max: 40, maxSesiones: 12, maxGeneral: 30 }, "SESIONES")).toBe(12)
    expect(duracionMaxima({ max: 40, maxSesiones: 12, maxGeneral: 30 }, "HORAS")).toBe(30)
  })
})
