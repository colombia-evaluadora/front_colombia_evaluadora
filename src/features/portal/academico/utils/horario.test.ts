import { describe, expect, it } from "vitest"

import type { FilaHorario } from "@/features/portal/academico/api/types"
import { diasVisibles, pieHorario, rotuloReceso } from "@/features/portal/academico/utils/horario"

const vacio = { asignatura: "", docente: "" }
const bloque = (sabado = vacio): FilaHorario => ({
  orden: 1,
  tipo: "BLOQUE",
  franja: "7:00 – 7:55",
  leyenda: "",
  dias: [vacio, vacio, vacio, vacio, vacio, sabado],
  jornada: "Mañana",
  responsable: "Carolina Medina",
})

describe("horario", () => {
  it("sin sábado", () => expect(diasVisibles([bloque()]).map((d) => d.nombre)).toHaveLength(5))
  it("con sábado", () =>
    expect(diasVisibles([bloque({ asignatura: "Artística", docente: "Lina Castro" })]).at(-1)?.nombre).toBe("Sábado"))
  it("receso", () => {
    expect(rotuloReceso({ franja: "9:45 – 10:15", leyenda: "" })).toBe("9:45 – 10:15 · Descanso")
    expect(rotuloReceso({ franja: "9:45 – 10:15", leyenda: "Receso" })).toBe("9:45 – 10:15 · Receso")
  })
  it("pie", () =>
    expect(pieHorario([bloque()], "Mañana")).toBe("Jornada Mañana · Responsable de grupo: Carolina Medina."))
})
