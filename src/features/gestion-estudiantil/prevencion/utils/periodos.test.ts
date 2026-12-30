import { describe, expect, it } from "vitest"

import type { OpcionPeriodo } from "@/features/gestion-estudiantil/prevencion/api/types"
import { opcionesPeriodoEvaluacion } from "@/features/gestion-estudiantil/prevencion/utils/periodos"

const periodo = (id: number, sede: number, sede_nombre: string) =>
  ({ fk_tperiodo_evaluacion: id, nombre: "Período 1", fk_tsede: sede, sede_nombre }) as OpcionPeriodo

const filas = [periodo(1, 10, "Central"), periodo(2, 20, "Norte")]

describe("opcionesPeriodoEvaluacion", () => {
  it("rotula la sede cuando hay varias", () => {
    expect(opcionesPeriodoEvaluacion(filas).map((o) => o.label)).toEqual(["Período 1 · Central", "Período 1 · Norte"])
  })
  it("deja solo los de la sede elegida, sin rótulo", () => {
    expect(opcionesPeriodoEvaluacion(filas, "20")).toEqual([{ value: "2", label: "Período 1" }])
  })
})
