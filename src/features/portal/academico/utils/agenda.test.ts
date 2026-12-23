import { describe, expect, it } from "vitest"

import type { ActividadAgenda } from "@/features/portal/academico/api/types"
import { toActividadCalendarioPortal } from "@/features/portal/academico/utils/agenda"

const base: ActividadAgenda = {
  id: 1,
  titulo: "Taller",
  asignatura: "Matemáticas",
  fechaInicio: "2027-05-05",
  fechaCierre: "2027-05-10",
  conResultado: false,
}

describe("toActividadCalendarioPortal", () => {
  it("estados", () => {
    expect(toActividadCalendarioPortal(base, "2027-05-07").status).toBe("en-curso")
    expect(toActividadCalendarioPortal(base, "2027-05-01").status).toBe("programada")
    expect(toActividadCalendarioPortal({ ...base, conResultado: true }, "2027-05-07").status).toBe("completada")
  })
  it("lleva la asignatura", () => expect(toActividadCalendarioPortal(base, "2027-05-07").asignatura).toBe("Matemáticas"))
})
