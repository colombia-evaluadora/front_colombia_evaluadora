import { describe, expect, it } from "vitest"

import { parseScheduleBlock } from "@/features/establishment/campuses/lib/schedule-block"

describe("bloqueo de quitar una jornada", () => {
  it("separa la jornada y una dependencia por línea", () => {
    const block = parseScheduleBlock(
      "No se puede quitar la jornada Tarde de Sede 2 porque tiene: 2 períodos académicos: 2026 - T y 2027 - T; 3 funcionarios con roles asignados: María López Díaz (Responsable de enseñanza), Luis Castro Mejía (Responsable de enseñanza) y Sandra Rojas Gil (Supervisor de sede). Los roles automáticos del Rector y de la Secretaria no impiden quitarla.",
    )
    expect(block).toEqual({
      schedule: "Tarde",
      campus: "Sede 2",
      intro: "No se puede quitar la jornada Tarde de Sede 2 porque tiene:",
      items: [
        "2 períodos académicos: 2026 - T y 2027 - T",
        "3 funcionarios con roles asignados: María López Díaz (Responsable de enseñanza), Luis Castro Mejía (Responsable de enseñanza) y Sandra Rojas Gil (Supervisor de sede)",
      ],
      closing: "Los roles automáticos del Rector y de la Secretaria no impiden quitarla.",
    })
  })

  it("otros errores no son este bloqueo", () => {
    expect(
      parseScheduleBlock("El consecutivo 2 ya existe en el establecimiento. Elija otro."),
    ).toBeNull()
  })
})
