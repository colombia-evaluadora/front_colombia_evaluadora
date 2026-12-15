import { describe, expect, it } from "vitest"

import {
  SIN_POLITICA_PENDIENTE,
  formatVigenteDesde,
  parsePoliticaPendiente,
} from "@/features/politica-datos/api/politica-pendiente"

const pendiente = {
  pendiente: true,
  primerIngreso: false,
  version: 3,
  vigenteDesde: "2026-12-01",
  resumen: "Cambió el plazo.",
}

describe("parsePoliticaPendiente", () => {
  it("lee el objeto suelto", () => {
    expect(parsePoliticaPendiente(pendiente)).toEqual(pendiente)
  })

  it("lee {rows:[{...}]}", () => {
    expect(parsePoliticaPendiente({ rows: [pendiente] })).toEqual(pendiente)
  })

  it("lee una fila con la columna resultado", () => {
    expect(parsePoliticaPendiente({ rows: [{ resultado: pendiente }] })).toEqual(pendiente)
    expect(parsePoliticaPendiente({ rows: [{ resultado: JSON.stringify(pendiente) }] })).toEqual(pendiente)
  })

  it("no bloquea con respuestas vacías o ajenas", () => {
    expect(parsePoliticaPendiente(null)).toEqual(SIN_POLITICA_PENDIENTE)
    expect(parsePoliticaPendiente({ rows: [] })).toEqual(SIN_POLITICA_PENDIENTE)
    expect(parsePoliticaPendiente({ pendiente: false })).toEqual(SIN_POLITICA_PENDIENTE)
    expect(parsePoliticaPendiente("<html>")).toEqual(SIN_POLITICA_PENDIENTE)
  })

  it("normaliza la versión ausente a null", () => {
    expect(parsePoliticaPendiente({ pendiente: true, primerIngreso: true, version: null }).version).toBeNull()
  })
})

describe("formatVigenteDesde", () => {
  it("formatea dd/MM/yyyy", () => {
    expect(formatVigenteDesde("2026-12-01")).toBe("01/12/2026")
    expect(formatVigenteDesde(null)).toBeNull()
  })
})
