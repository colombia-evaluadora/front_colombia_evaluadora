import { describe, expect, it } from "vitest"

import { agruparPorPeriodo, type ObservacionRow } from "@/features/portal/seguimiento/observaciones/utils/agrupar"

const fila = (pk: number, periodo: number, orden: number, fecha: string): ObservacionRow => ({
  fk_tperiodo_evaluacion: periodo,
  periodo_nombre: `Período ${orden}`,
  periodo_orden: orden,
  anio: 2027,
  pk,
  fecha,
  titulo: `T${pk}`,
  observacion: `O${pk}`,
})

describe("agruparPorPeriodo", () => {
  it("el período más reciente primero y, dentro, la observación más reciente", () => {
    const grupos = agruparPorPeriodo([
      fila(1, 10, 1, "2027-03-31"),
      fila(2, 20, 2, "2027-05-20"),
      fila(3, 20, 2, "2027-05-28"),
    ])
    expect(grupos.map((g) => g.nombre)).toEqual(["Período 2", "Período 1"])
    expect(grupos[0].observaciones.map((o) => o.id)).toEqual([3, 2])
  })
  it("sin filas no hay grupos", () => expect(agruparPorPeriodo([])).toEqual([]))
})
