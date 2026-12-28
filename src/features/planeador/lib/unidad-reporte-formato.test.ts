import { describe, expect, it } from "vitest"

import { comillasCss, datosEncabezado, datosPie, ESTADOS_REPORTE } from "./unidad-reporte-formato"

describe("formato del reporte de la secuencia", () => {
  const formato = {
    ee_dane: "111",
    ee_nit: "900",
    sede_nombre: "Central",
    enc_codigo_dane: true,
    enc_nit: false,
    enc_sede: true,
    ee_direccion: "Calle 1",
    pie_direccion: false,
    texto_pie: "Documento interno",
  }

  it("solo lo que el establecimiento encendió", () => {
    expect(datosEncabezado(formato)).toEqual(["DANE 111", "Sede Central"])
    expect(datosPie(formato)).toEqual(["Documento interno"])
  })

  it("los cinco estados de la Regla 93", () => {
    expect(Object.values(ESTADOS_REPORTE)).toEqual(["Completada", "Programada", "En curso", "Retrasada", "Por calificar"])
  })

  it("no deja cerrar la cadena CSS", () => {
    expect(comillasCss('a "b"\n</style>')).toBe('"a  b   /style "')
  })
})
