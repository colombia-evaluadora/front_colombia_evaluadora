import { describe, expect, it } from "vitest"

import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"
import { conteosVisibles, eventosDelMes } from "./calendario-eventos"

const act = (id: number, inicio: string, cierre: string, extra: Partial<ActividadCalendario> = {}) =>
  ({ id, titulo: `T${id}`, fechaInicio: inicio, fechaCierre: cierre, status: "pending", ...extra }) as ActividadCalendario

describe("calendario-eventos", () => {
  it("planta inicio y cierre solo dentro del mes y no duplica un solo día", () => {
    const mapa = eventosDelMes(
      [act(1, "2026-03-02", "2026-03-10"), act(2, "2026-03-05", "2026-03-05"), act(3, "2026-02-20", "2026-03-03")],
      "2026-03-01",
      "2026-03-31",
      false,
    )
    expect(mapa.get(2)?.map((e) => e.id)).toEqual([1])
    expect(mapa.get(10)?.map((e) => e.id)).toEqual([1])
    expect(mapa.get(5)?.map((e) => e.id)).toEqual([2])
    expect(mapa.get(3)?.map((e) => e.id)).toEqual([3])
    expect(mapa.get(20)).toBeUndefined()
  })

  it("agrega el docente a la etiqueta cuando la vista mezcla varios", () => {
    const mapa = eventosDelMes([act(1, "2026-03-02", "2026-03-02", { docenteNombre: "Ana" })], "2026-03-01", "2026-03-31", true)
    expect(mapa.get(2)?.[0].label).toBe("T1 · Ana")
  })

  it("con un estado elegido, las demás tarjetas van en 0", () => {
    expect(conteosVisibles({ pending: 3, completed: 2 }, "pending")).toEqual({ pending: 3, completed: 0 })
    expect(conteosVisibles({ pending: 3, completed: 2 }, undefined)).toEqual({ pending: 3, completed: 2 })
  })
})
