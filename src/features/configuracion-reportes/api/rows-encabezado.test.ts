import { describe, expect, it } from "vitest"

import { documentosSearchSchema } from "@/features/configuracion-reportes/api/schema"
import { toEncabezadoBody, toEncabezadoPie, toEncabezadoQuery, type EncabezadoPieRow } from "@/features/configuracion-reportes/api/rows-encabezado"
import type { BorradorEncabezado } from "@/features/configuracion-reportes/api/types"
import { borradorEncabezadoInicial } from "@/features/configuracion-reportes/lib/encabezado"

const fila: EncabezadoPieRow = {
  fk_testablecimiento: "1",
  tipo: "MEMBRETE_PROPIO",
  tipo_nombre: "Membrete propio",
  enc_codigo_dane: true,
  enc_nit: true,
  enc_resolucion: false,
  enc_sede: true,
  enc_municipio: false,
  lema: null,
  pie_direccion: true,
  pie_telefono: false,
  pie_correo: true,
  pie_pagina_web: false,
  texto_pie: "Documento oficial",
  fk_membrete: "9500",
  membrete_nombre: "membrete-iecentral.png",
  ajustado: true,
  solo_lectura: false,
  ultima_modificacion: "2027-02-03T11:20:00",
  establecimiento: {
    nombre: "Institución Educativa IE Central",
    codigo_dane: "168001000123",
    nit: "890.200.123-4",
    resolucion: "0456 de 2010",
    municipio: "Bucaramanga",
    direccion: "Calle 5 # 2-10",
    telefono: "607 601 2345",
    correo: "contacto@iecentral.edu.co",
    pagina_web: null,
    fk_escudo: 77,
  },
}

describe("toEncabezadoPie", () => {
  it("pasa de snake a camel y convierte los ids", () => {
    const e = toEncabezadoPie(fila)
    expect(e).toMatchObject({
      establecimientoId: 1,
      tipo: "MEMBRETE_PROPIO",
      encResolucion: false,
      pieTelefono: false,
      textoPie: "Documento oficial",
      fkMembrete: 9500,
      membreteNombre: "membrete-iecentral.png",
      ajustado: true,
      soloLectura: false,
      ultimaModificacion: "2027-02-03T11:20:00",
    })
    expect(e.establecimiento).toMatchObject({ nombre: "Institución Educativa IE Central", codigoDane: "168001000123", paginaWeb: null, fkEscudo: 77 })
  })

  it("un lema nulo es texto vacío y un tipo desconocido cae a Estándar", () => {
    const e = toEncabezadoPie({ ...fila, tipo: "OTRO", lema: null, fk_membrete: null, membrete_nombre: null, ultima_modificacion: null })
    expect(e).toMatchObject({ tipo: "ESTANDAR", lema: "", fkMembrete: null, membreteNombre: null, ultimaModificacion: null })
  })

  it("el establecimiento puede llegar como texto JSON", () => {
    const e = toEncabezadoPie({ ...fila, establecimiento: JSON.stringify(fila.establecimiento) })
    expect(e.establecimiento.nit).toBe("890.200.123-4")
  })
})

describe("toEncabezadoBody", () => {
  const borrador: BorradorEncabezado = { ...borradorEncabezadoInicial(toEncabezadoPie(fila)), lema: "  Con lema  ", textoPie: "   " }

  it("manda todo el formulario con los nombres del back; lo vacío va como NULL", () => {
    expect(toEncabezadoBody({ establecimiento: null }, borrador)).toEqual({
      TIPO: "MEMBRETE_PROPIO",
      ENC_CODIGO_DANE: true,
      ENC_NIT: true,
      ENC_RESOLUCION: false,
      ENC_SEDE: true,
      ENC_MUNICIPIO: false,
      LEMA: "Con lema",
      PIE_DIRECCION: true,
      PIE_TELEFONO: false,
      PIE_CORREO: true,
      PIE_PAGINA_WEB: false,
      TEXTO_PIE: null,
      FK_MEMBRETE: 9500,
    })
  })

  it("el establecimiento solo viaja si lo eligió el Superadministrador", () => {
    expect(toEncabezadoBody({ establecimiento: 2 }, borrador).ESTABLECIMIENTO).toBe(2)
    expect("ESTABLECIMIENTO" in toEncabezadoBody({ establecimiento: null }, borrador)).toBe(false)
  })
})

describe("toEncabezadoQuery", () => {
  it("sin establecimiento no hay query string", () => {
    expect(toEncabezadoQuery({ establecimiento: null })).toBe("")
    expect(toEncabezadoQuery({ establecimiento: 2 })).toBe("?ESTABLECIMIENTO=2")
  })
})

describe("documentosSearchSchema.pestana", () => {
  it("lee la pestaña y una inválida cae a la primera", () => {
    expect(documentosSearchSchema.parse({ pestana: "ENCABEZADO" }).pestana).toBe("ENCABEZADO")
    expect(documentosSearchSchema.parse({ pestana: "OTRA" }).pestana).toBeUndefined()
    expect(documentosSearchSchema.parse({}).pestana).toBeUndefined()
  })
})
