import { describe, expect, it } from "vitest"

import { toPaginated } from "@/lib/pagination"

import {
  toDocumentoResumen,
  toDocumentosQuery,
  toEstablecimientoOpcion,
  toRestablecerBody,
  toVistaPreviaFilters,
  type DocumentoRow,
} from "@/features/configuracion-reportes/api/rows"
import { documentosSearchSchema } from "@/features/configuracion-reportes/api/schema"
import type { DocumentosParams } from "@/features/configuracion-reportes/api/types"

const fila = (extra: Partial<DocumentoRow> = {}): DocumentoRow => ({
  pk: "7",
  codigo: "CONSTANCIA_ESTUDIO",
  nombre: "Constancia de estudio",
  modulo: "Cobertura Educativa",
  estado: "AJUSTADO",
  ultima_modificacion: "2027-10-12T09:30:00",
  puede_configurar: true,
  puede_restablecer: true,
  restablecible: true,
  total_count: "25",
  ...extra,
})

const params = (extra: Partial<DocumentosParams> = {}): DocumentosParams => ({
  buscar: "",
  modulo: "",
  estado: "",
  establecimiento: null,
  page: 0,
  pageSize: 10,
  ...extra,
})

describe("toDocumentoResumen", () => {
  it("pasa snake_case a camelCase y el pk (bigint como texto) a número", () => {
    expect(toDocumentoResumen(fila())).toEqual({
      id: 7,
      codigo: "CONSTANCIA_ESTUDIO",
      nombre: "Constancia de estudio",
      modulo: "Cobertura Educativa",
      estado: "AJUSTADO",
      ultimaModificacion: "2027-10-12T09:30:00",
      puedeConfigurar: true,
      puedeRestablecer: true,
      restablecible: true,
    })
  })

  it("un documento Base no trae fecha de modificación", () => {
    const d = toDocumentoResumen(
      fila({
        estado: "BASE",
        ultima_modificacion: null,
        puede_restablecer: false,
        restablecible: false,
      }),
    )
    expect(d.ultimaModificacion).toBeNull()
    expect(d.puedeRestablecer).toBe(false)
  })

  it("el total viene repetido en cada fila: pageCount sale de total_count", () => {
    const pagina = toPaginated([fila(), fila({ pk: 8 })], { pageSize: 10, map: toDocumentoResumen })
    expect(pagina.totalCount).toBe(25)
    expect(pagina.pageCount).toBe(3)
    expect(pagina.rows.map((d) => d.id)).toEqual([7, 8])
  })
})

describe("toEstablecimientoOpcion", () => {
  it("el id llega a veces como texto", () => {
    expect(toEstablecimientoOpcion({ id: "3", nombre: "IE Central" })).toEqual({
      id: 3,
      nombre: "IE Central",
    })
  })
})

describe("toDocumentosQuery", () => {
  it("sin filtros manda solo la página (desde 0) y el tamaño", () => {
    expect(toDocumentosQuery(params())).toBe("PAGE=0&SIZE=10")
  })

  it("manda los filtros con los nombres del back y recorta el texto", () => {
    const query = new URLSearchParams(
      toDocumentosQuery(
        params({
          buscar: "  constancia ",
          modulo: "Gestión Académica",
          estado: "BASE",
          establecimiento: 2,
          page: 1,
          pageSize: 20,
        }),
      ),
    )
    expect(Object.fromEntries(query)).toEqual({
      Q: "constancia",
      MODULO: "Gestión Académica",
      ESTADO: "BASE",
      ESTABLECIMIENTO: "2",
      PAGE: "1",
      SIZE: "20",
    })
  })
})

describe("bodies de las acciones", () => {
  it("la vista previa y el restablecer mandan ESTABLECIMIENTO solo si se eligió uno", () => {
    expect(toVistaPreviaFilters({ id: 4, establecimiento: null })).toEqual({ ID: 4 })
    expect(toVistaPreviaFilters({ id: 4, establecimiento: 2 })).toEqual({
      ID: 4,
      ESTABLECIMIENTO: 2,
    })
    expect(toRestablecerBody({ id: 4, establecimiento: null })).toEqual({})
    expect(toRestablecerBody({ id: 4, establecimiento: 2 })).toEqual({ ESTABLECIMIENTO: 2 })
  })
})

describe("documentosSearchSchema", () => {
  it("una URL inválida cae a sin filtro y a la primera página", () => {
    const search = documentosSearchSchema.parse({
      estado: "OTRO",
      establecimiento: "x",
      page: "-3",
      pageSize: "0",
    })
    expect(search).toMatchObject({
      estado: undefined,
      establecimiento: undefined,
      page: 0,
      pageSize: 10,
    })
  })

  it("lee los filtros válidos", () => {
    expect(documentosSearchSchema.parse({ estado: "AJUSTADO", establecimiento: "2", page: "1" })).toMatchObject({
      estado: "AJUSTADO",
      establecimiento: 2,
      page: 1,
    })
  })
})
