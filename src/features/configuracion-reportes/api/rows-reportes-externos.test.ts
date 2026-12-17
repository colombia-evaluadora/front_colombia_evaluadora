import { describe, expect, it } from "vitest"

import {
  desenvolver,
  toCabeceraBody,
  toColumnaBody,
  toEquivalencia,
  toEquivalenciasBody,
  toReporteCreado,
  toReporteDetalle,
  toReporteResumen,
  toReportesQuery,
  toResultadoActivacion,
  type ReporteRow,
} from "@/features/configuracion-reportes/api/rows-reportes-externos"
import type { ReportesParams } from "@/features/configuracion-reportes/api/types-reportes-externos"

const fila: ReporteRow = {
  pk: "7",
  codigo: "SIMAT",
  nombre: "SIMAT · Matrícula",
  sistema_destino: "SIMAT",
  fk_unidad: "31",
  unidad: "Matrícula",
  version: "2026.3",
  estado: "BORRADOR",
  vigente_desde: "2026-03-01T00:00:00",
  version_activa: "2026.2",
  siguiente_version: "2026.4",
  puede_modificar: true,
  puede_activar: true,
  puede_eliminar: false,
  puede_nueva_version: false,
  puede_inactivar: false,
}

const params: ReportesParams = { buscar: "  simat ", estado: "", unidad: null, orden: "", desc: false, page: 0, pageSize: 10 }

describe("toReporteResumen", () => {
  it("pasa a camelCase, numera los ids y deja la fecha sin hora", () => {
    expect(toReporteResumen(fila)).toMatchObject({
      id: 7,
      unidadId: 31,
      sistemaDestino: "SIMAT",
      vigenteDesde: "2026-03-01",
      versionActiva: "2026.2",
      siguienteVersion: "2026.4",
      puedeActivar: true,
      puedeEliminar: false,
    })
  })

  it("sin versión Activa ni vigencia quedan null", () => {
    expect(toReporteResumen({ ...fila, version_activa: null, vigente_desde: null })).toMatchObject({ versionActiva: null, vigenteDesde: null })
  })
})

describe("toReportesQuery", () => {
  it("manda solo lo que hay y PAGE desde 0", () => {
    expect(toReportesQuery(params)).toBe("Q=simat&PAGE=0&SIZE=10")
  })

  it("manda estado, unidad y orden con su dirección", () => {
    const q = new URLSearchParams(toReportesQuery({ ...params, buscar: "", estado: "ACTIVO", unidad: 31, orden: "sistemaDestino", desc: true, page: 2 }))
    expect(Object.fromEntries(q)).toEqual({ ESTADO: "ACTIVO", UNIDAD: "31", ORDEN: "sistema", DIRECCION: "desc", PAGE: "2", SIZE: "10" })
  })
})

describe("toReporteDetalle", () => {
  const detalle = {
    pk: 7,
    codigo: "SIMAT",
    nombre: "SIMAT · Matrícula",
    sistema_destino: "SIMAT",
    fk_unidad: 31,
    unidad: "Matrícula",
    fk_formato: 40,
    formato: "Excel",
    periodicidad: null,
    vigente_desde: null,
    version: "2026.3",
    estado: "BORRADOR",
    version_activa: "",
    siguiente_version: "2026.4",
    puede_modificar: true,
    columnas: [
      {
        pk: 1,
        orden: 1,
        encabezado: "TIPO_DOC",
        fk_dato: 9,
        campo: "tipo_documento",
        dato_nombre: "Tipo de documento",
        formato: null,
        obligatorio: true,
        sensible: false,
        es_lista: true,
        equivalencias_total: 6,
        equivalencias_con_codigo: 4,
        sin_equivalencia: 2,
      },
    ],
  }

  it("lee el JSONB de la columna reporte, ya objeto o como texto", () => {
    const esperado = {
      id: 7,
      formatoId: 40,
      periodicidad: "",
      vigenteDesde: null,
      versionActiva: null,
      siguienteVersion: "2026.4",
      puedeModificar: true,
      columnas: [{ id: 1, datoNombre: "Tipo de documento", formato: "", esLista: true, equivalenciasConCodigo: 4, sinEquivalencia: 2 }],
    }
    expect(toReporteDetalle({ reporte: detalle })).toMatchObject(esperado)
    expect(toReporteDetalle({ reporte: JSON.stringify(detalle) })).toMatchObject(esperado)
  })

  it("si la fila ya es el objeto no hace falta la columna", () => {
    expect(desenvolver<{ pk: number }>({ pk: 3 }, "reporte").pk).toBe(3)
  })
})

describe("respuestas de las escrituras", () => {
  it("crear y nueva versión devuelven pk, código y versión", () => {
    expect(toReporteCreado({ reporte: { pk: "9", codigo: "SIMAT", version: "2026.3" } })).toEqual({ id: 9, codigo: "SIMAT", version: "2026.3" })
  })

  it("activar informa la versión que pasó a Inactivo", () => {
    const r = toResultadoActivacion({ resultado: { activada: { pk: 9, version: "2026.3" }, inactivada: { pk: 8, version: "2026.2" } } })
    expect(r).toEqual({ activada: { id: 9, version: "2026.3" }, inactivada: { id: 8, version: "2026.2" } })
    expect(toResultadoActivacion({ resultado: { activada: { pk: 9, version: "2027.1" }, inactivada: null } }).inactivada).toBeNull()
  })
})

describe("cuerpos de escritura", () => {
  it("la cabecera va en UPPER_SNAKE, recortada, y sin vigencia si está vacía", () => {
    expect(
      toCabeceraBody({ nombre: " SIMPADE ", sistemaDestino: "SIMPADE", unidad: "31", formato: "40", periodicidad: "", vigenteDesde: "" }),
    ).toEqual({ NOMBRE: "SIMPADE", SISTEMA_DESTINO: "SIMPADE", UNIDAD: 31, FORMATO: 40, PERIODICIDAD: "" })
    expect(
      toCabeceraBody({ nombre: "SIMPADE", sistemaDestino: "SIMPADE", unidad: "31", formato: "40", periodicidad: "Anual", vigenteDesde: "2027-01-01" }),
    ).toMatchObject({ VIGENTE_DESDE: "2027-01-01", PERIODICIDAD: "Anual" })
  })

  it("la columna manda números y el interruptor como booleano", () => {
    expect(toColumnaBody({ orden: "3", encabezado: " FEC_NAC ", dato: "12", formato: "AAAA-MM-DD", obligatorio: true })).toEqual({
      ORDEN: 3,
      ENCABEZADO: "FEC_NAC",
      DATO: 12,
      FORMATO: "AAAA-MM-DD",
      OBLIGATORIO: true,
    })
  })

  it("EQUIVALENCIAS viaja como JSON serializado", () => {
    expect(toEquivalenciasBody([{ valor: 5, codigo: "1" }])).toEqual({ EQUIVALENCIAS: '[{"valor":5,"codigo":"1"}]' })
  })
})

describe("toEquivalencia", () => {
  it("los códigos nulos quedan vacíos", () => {
    expect(
      toEquivalencia({ pk_valor: "3", nombre: "Otra", codigo_oficial: null, codigo_columna: null, codigo_efectivo: null, sin_equivalencia: true }),
    ).toEqual({ valorId: 3, nombre: "Otra", codigoOficial: "", codigoColumna: "", codigoEfectivo: "", sinEquivalencia: true })
  })
})
