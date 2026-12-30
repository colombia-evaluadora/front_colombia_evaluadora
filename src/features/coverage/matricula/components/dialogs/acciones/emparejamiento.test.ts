import { describe, expect, it } from "vitest"

import { toEmparejamientoBody, type Emparejamiento } from "@/features/coverage/matricula/api/acciones-lote"
import { elegidoInicial, textoEmparejamiento } from "@/features/coverage/matricula/components/dialogs/acciones/compartido"

const base: Emparejamiento = {
  tipo: "Cambio de jornada",
  mismoPlan: false,
  escalaDistinta: false,
  periodos: [
    { origen: "P1", enCurso: null, opciones: ["P1", "P2"], destino: "P1" },
    { origen: "P2", enCurso: null, opciones: ["P1", "P2"], destino: null },
    { origen: "P3", enCurso: 40, opciones: ["P1", "P2"], destino: "P2" },
  ],
  asignaturas: [{ origen: "Inglés", destino: "Inglés", opciones: ["Inglés"], estado: "EMPAREJADA" }],
}

describe("emparejamiento de notas", () => {
  it("resume lo que de verdad se homologa y lo que queda en el historial", () => {
    expect(textoEmparejamiento(base, elegidoInicial(base))).toBe(
      "1 período homologado · P3 combina la nota parcial (40 %) con las del grupo nuevo · 1 período queda solo en el historial · todas las asignaturas con equivalente",
    )
  })

  it("sin períodos en el destino no dice que se homologa algo", () => {
    const sin = { ...base, periodos: base.periodos.map((p) => ({ ...p, opciones: [], destino: null })) }
    expect(textoEmparejamiento(sin, elegidoInicial(sin))).toContain("ningún período homologado · 3 períodos quedan solo en el historial")
  })

  it("un período sin destino viaja como null", () => {
    expect(toEmparejamientoBody(elegidoInicial(base))?.PERIODOS[1]).toEqual({ ORIGEN: "P2", DESTINO: null })
  })
})
