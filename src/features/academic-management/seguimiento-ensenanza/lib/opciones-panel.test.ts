import { describe, expect, it } from "vitest"

import { PANEL_VACIO, type OpcionesSeguimiento } from "@/features/academic-management/seguimiento-ensenanza/api/types"
import { opcionesDelPanel, periodosDeSede } from "@/features/academic-management/seguimiento-ensenanza/lib/opciones-panel"

const op = (value: string, sede = "", jornada = "", inicio = "", fin = "") => ({
  value,
  label: `op${value}`,
  sede,
  jornada,
  inicio,
  fin,
})

const opciones: OpcionesSeguimiento = {
  sedes: [op("1", "1"), op("2", "2")],
  jornadas: [op("501", "", "501"), op("502", "", "502")],
  grupos: [op("10", "1", "501"), op("11", "1", "502"), op("20", "2", "501")],
  asignaturas: [op("7")],
  periodos: [op("70", "1"), op("71", "2")],
}

describe("opcionesDelPanel", () => {
  it("sin elegir nada ofrece todo", () => {
    const o = opcionesDelPanel(opciones, PANEL_VACIO)
    expect(o.grupos).toHaveLength(3)
    expect(o.periodos).toHaveLength(2)
    expect(o.jornadas).toHaveLength(2)
  })

  it("la sede acota grupos, períodos y jornadas con grupos en ella", () => {
    const o = opcionesDelPanel(opciones, { ...PANEL_VACIO, sede: "2" })
    expect(o.grupos.map((g) => g.value)).toEqual(["20"])
    expect(o.periodos.map((p) => p.value)).toEqual(["71"])
    expect(o.jornadas.map((j) => j.value)).toEqual(["501"])
  })

  it("los períodos de la agenda salen de la sede del Responsable, o todos sin sede", () => {
    expect(periodosDeSede(opciones.periodos, 2)).toEqual([
      { id: 71, nombre: "op71", startDate: undefined, endDate: undefined },
    ])
    expect(periodosDeSede(opciones.periodos, undefined)).toHaveLength(2)
  })

  it("los períodos con fechas pasan sus fechas al calendario", () => {
    const conFechas = [op("72", "1", "", "2026-08-01", "2026-11-30")]
    expect(periodosDeSede(conFechas, 1)).toEqual([
      { id: 72, nombre: "op72", startDate: "2026-08-01", endDate: "2026-11-30" },
    ])
  })

  it("la jornada acota los grupos", () => {
    const o = opcionesDelPanel(opciones, { ...PANEL_VACIO, sede: "1", jornada: "502" })
    expect(o.grupos.map((g) => g.value)).toEqual(["11"])
  })
})
