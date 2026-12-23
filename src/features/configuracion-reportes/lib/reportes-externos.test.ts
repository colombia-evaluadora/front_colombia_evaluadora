import { describe, expect, it } from "vitest"

import type { ColumnaReporte, Equivalencia, ReporteResumen } from "@/features/configuracion-reportes/api/types-reportes-externos"
import {
  cambiosEquivalencias,
  codigosIniciales,
  contarSinEquivalencia,
  ordenarColumnas,
  resumenDeDetalle,
  siguienteOrden,
  textoActivar,
  textoEquivalencias,
  tituloActivar,
  vistaPreviaActivar,
} from "@/features/configuracion-reportes/lib/reportes-externos"

const columna = (orden: number, extra: Partial<ColumnaReporte> = {}): ColumnaReporte => ({
  id: orden * 10,
  orden,
  encabezado: `COL_${orden}`,
  datoId: 1,
  campo: "campo",
  datoNombre: "Dato",
  formato: "",
  obligatorio: false,
  sensible: false,
  esLista: false,
  equivalenciasTotal: 0,
  equivalenciasConCodigo: 0,
  sinEquivalencia: 0,
  ...extra,
})

const equivalencia = (valorId: number, efectivo: string): Equivalencia => ({
  valorId,
  nombre: `Valor ${valorId}`,
  codigoOficial: efectivo,
  codigoColumna: "",
  codigoEfectivo: efectivo,
  sinEquivalencia: !efectivo,
})

const reporte: ReporteResumen = {
  id: 1,
  codigo: "SIMAT",
  nombre: "SIMAT · Matrícula",
  sistemaDestino: "SIMAT",
  unidadId: 1,
  unidad: "Matrícula",
  version: "2026.3",
  estado: "BORRADOR",
  vigenteDesde: null,
  versionActiva: "2026.2",
  siguienteVersion: "2026.4",
  puedeModificar: true,
  puedeActivar: true,
  puedeEliminar: true,
  puedeNuevaVersion: false,
  puedeInactivar: false,
}

describe("textoEquivalencias", () => {
  it("un dato de lista muestra «con código de total»; el resto, una raya", () => {
    expect(textoEquivalencias(columna(1, { esLista: true, equivalenciasConCodigo: 7, equivalenciasTotal: 9 }))).toBe("7 de 9")
    expect(textoEquivalencias(columna(2))).toBe("—")
  })
})

describe("siguienteOrden", () => {
  it("propone el primer orden libre", () => {
    expect(siguienteOrden([])).toBe(1)
    expect(siguienteOrden([columna(1), columna(2), columna(4)])).toBe(3)
  })

  it("con los 40 ocupados no propone ninguno", () => {
    expect(siguienteOrden(Array.from({ length: 40 }, (_, i) => columna(i + 1)))).toBeNull()
  })
})

describe("ordenarColumnas", () => {
  const columnas = [columna(2, { encabezado: "B" }), columna(1, { encabezado: "C" }), columna(3, { encabezado: "A" })]

  it("sin orden elegido va por el orden de la columna", () => {
    expect(ordenarColumnas(columnas, []).map((c) => c.orden)).toEqual([1, 2, 3])
  })

  it("ordena por texto y respeta la dirección", () => {
    expect(ordenarColumnas(columnas, [{ id: "encabezado", desc: false }]).map((c) => c.encabezado)).toEqual(["A", "B", "C"])
    expect(ordenarColumnas(columnas, [{ id: "encabezado", desc: true }]).map((c) => c.encabezado)).toEqual(["C", "B", "A"])
  })

  it("no altera la lista original", () => {
    ordenarColumnas(columnas, [{ id: "orden", desc: true }])
    expect(columnas.map((c) => c.orden)).toEqual([2, 1, 3])
  })
})

describe("equivalencias", () => {
  const lista = [equivalencia(1, "1"), equivalencia(2, "2"), equivalencia(3, "")]

  it("el modal abre con el código efectivo de cada valor", () => {
    expect(codigosIniciales(lista)).toEqual({ 1: "1", 2: "2", 3: "" })
    expect(contarSinEquivalencia(lista, codigosIniciales(lista))).toBe(1)
  })

  it("solo viaja lo que cambió y un código vaciado va vacío", () => {
    expect(cambiosEquivalencias(lista, { 1: "1", 2: "", 3: " 9 " })).toEqual([
      { valor: 2, codigo: "" },
      { valor: 3, codigo: "9" },
    ])
    expect(cambiosEquivalencias(lista, codigosIniciales(lista))).toEqual([])
  })

  it("el contador de «Sin equivalencia» sigue lo escrito", () => {
    expect(contarSinEquivalencia(lista, { 1: "1", 2: "2", 3: "9" })).toBe(0)
    expect(contarSinEquivalencia(lista, { 1: " ", 2: "2", 3: "" })).toBe(2)
  })
})

describe("Activar", () => {
  it("el texto nombra la versión que pasa a Inactivo", () => {
    expect(tituloActivar(reporte)).toBe("Activar SIMAT · Matrícula · versión 2026.3")
    expect(textoActivar(reporte)).toContain("Activar la versión 2026.3: la 2026.2 pasará a Inactivo.")
    expect(textoActivar({ ...reporte, versionActiva: null })).toMatch(/^Activar la versión 2026\.3\. /)
  })

  it("la vista previa lista las dos versiones", () => {
    expect(vistaPreviaActivar(reporte)).toEqual([
      { version: "2026.3", ahora: "Borrador", despues: "Activo" },
      { version: "2026.2", ahora: "Activo", despues: "Inactivo" },
    ])
    expect(vistaPreviaActivar({ ...reporte, versionActiva: null })).toHaveLength(1)
  })
})

describe("resumenDeDetalle", () => {
  const detalle = {
    id: 7,
    codigo: "SIMAT",
    nombre: "SIMAT · Matrícula",
    sistemaDestino: "SIMAT",
    unidadId: 31,
    unidad: "Matrícula",
    formatoId: 40,
    formato: "Excel",
    periodicidad: "",
    vigenteDesde: null,
    version: "2026.3",
    estado: "BORRADOR" as const,
    versionActiva: "2026.2",
    siguienteVersion: "2026.4",
    puedeModificar: true,
    columnas: [],
  }

  it("toma las versiones del detalle y habilita por estado", () => {
    expect(resumenDeDetalle(detalle)).toMatchObject({
      versionActiva: "2026.2",
      siguienteVersion: "2026.4",
      puedeActivar: true,
      puedeEliminar: true,
      puedeNuevaVersion: false,
      puedeInactivar: false,
    })
    expect(resumenDeDetalle({ ...detalle, estado: "ACTIVO", puedeModificar: false })).toMatchObject({
      puedeActivar: false,
      puedeNuevaVersion: true,
      puedeInactivar: true,
    })
    expect(textoActivar(resumenDeDetalle(detalle))).toContain("Activar la versión 2026.3: la 2026.2 pasará a Inactivo.")
  })
})
