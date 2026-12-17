import { describe, expect, it } from "vitest"

import {
  corteElegido,
  MENSAJE_SIN_PARAMETROS,
  motivoSinGenerarCalidad,
  opcionesCorte,
  puedeGenerarCalidad,
  toCortesCalidad,
} from "@/features/coverage/informes-reportes/lib/calidad-cortes"

const fila = {
  parametros: {
    hay_version: true,
    version: "2027.1",
    cortes: [
      { nombre: "Corte de abril", mes: 4, dia: 30, fecha: "2027-04-30" },
      { nombre: "Corte de julio", mes: "7", dia: "31", fecha: "2027-07-31T00:00:00" },
    ],
  },
}

describe("toCortesCalidad", () => {
  it("lee el JSONB de la columna parametros y deja la fecha sin hora", () => {
    expect(toCortesCalidad(fila)).toEqual({
      hayVersion: true,
      version: "2027.1",
      cortes: [
        { nombre: "Corte de abril", mes: 4, dia: 30, fecha: "2027-04-30" },
        { nombre: "Corte de julio", mes: 7, dia: 31, fecha: "2027-07-31" },
      ],
    })
  })

  it("acepta el JSONB como texto", () => {
    expect(toCortesCalidad({ parametros: JSON.stringify(fila.parametros) }).cortes).toHaveLength(2)
  })

  it("sin versión Activa no hay cortes", () => {
    expect(toCortesCalidad({ parametros: { hay_version: false, version: null, cortes: [] } })).toEqual({ hayVersion: false, version: null, cortes: [] })
  })
})

describe("selector Corte", () => {
  const { cortes } = toCortesCalidad(fila)

  it("el valor es la fecha y la etiqueta lleva el nombre y la fecha dd/mm/aaaa", () => {
    expect(opcionesCorte(cortes)[0]).toEqual({ value: "2027-04-30", label: "Corte de abril · 30/04/2027" })
  })

  it("un corte que ya no está entre los de la versión no se conserva", () => {
    expect(corteElegido(cortes, "2027-07-31")).toBe("2027-07-31")
    expect(corteElegido(cortes, "2026-01-01")).toBe("")
    expect(corteElegido([], "2027-07-31")).toBe("")
  })
})

describe("Generar", () => {
  it("necesita período y versión Activa", () => {
    expect(puedeGenerarCalidad({ periodo: 5, hayVersion: true })).toBe(true)
    expect(puedeGenerarCalidad({ periodo: undefined, hayVersion: true })).toBe(false)
    expect(puedeGenerarCalidad({ periodo: 5, hayVersion: false })).toBe(false)
  })

  it("sin versión el motivo es el aviso del prototipo", () => {
    expect(motivoSinGenerarCalidad({ periodo: 5, hayVersion: false })).toBe(MENSAJE_SIN_PARAMETROS)
    expect(MENSAJE_SIN_PARAMETROS).toBe("No hay parámetros de calidad vigentes. Pida al Superadministrador que los configure.")
    expect(motivoSinGenerarCalidad({ periodo: undefined, hayVersion: true })).toBe("Elija el período académico primero")
    expect(motivoSinGenerarCalidad({ periodo: 5, hayVersion: true })).toBeNull()
  })
})
