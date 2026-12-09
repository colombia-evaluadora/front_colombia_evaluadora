import { describe, expect, it } from "vitest"

import {
  compararCriterios,
  etiquetaTotal,
  resumenCambio,
  SIN_RESULTADO,
  type ColumnaComparable,
} from "@/features/planeador/lib/aprobacion-correccion"

const niveles: Record<number, string> = { 1: "Medio · 25", 2: "Alto · 40" }
const columnas: ColumnaComparable[] = [
  { titulo: "Expresión oral", criterioId: 10, etiquetaValor: (n) => (n ? "Alto · 30" : "Sin valor") },
  { titulo: "Contenido", criterioId: 11, etiquetaValor: (n) => (n?.nivelId ? niveles[n.nivelId] : "Sin valor") },
]
const detalle = (nivel: number) => [
  { pkCriterio: 10, pkNivel: 5, valor: 30 },
  { pkCriterio: 11, pkNivel: nivel, valor: 25 },
]

describe("compararCriterios", () => {
  const anterior = { nota: 6, porcentaje: 55, valoracion: null, resultado: { detalle: detalle(1) } }
  const propuesto = { nota: 7.3, porcentaje: 70, valoracion: null, resultado: { detalle: detalle(2) } }

  it("marca solo el criterio que cambió, con nuevo y anterior", () => {
    expect(compararCriterios(columnas, anterior, propuesto)).toEqual([
      { criterioId: 10, nuevo: "Alto · 30", anterior: "Alto · 30", cambio: false },
      { criterioId: 11, nuevo: "Alto · 40", anterior: "Medio · 25", cambio: true },
    ])
  })

  it("eliminar deja «Sin resultado» en todas las celdas", () => {
    const celdas = compararCriterios(columnas, anterior, { eliminar: true })
    expect(celdas?.every((c) => c.nuevo === SIN_RESULTADO && c.cambio)).toBe(true)
  })

  it("sin resultado propuesto no hay criterios que comparar", () => {
    expect(compararCriterios(columnas, anterior, { ...propuesto, resultado: null })).toBeNull()
  })
})

describe("resumenCambio", () => {
  it("nombra el criterio que cambió", () => {
    const s = {
      anterior: { porcentaje: 55, nota: 6, valoracion: null, resultado: { detalle: detalle(1) } },
      propuesto: { porcentaje: 70, nota: 7.3, valoracion: null, resultado: { detalle: detalle(2) } },
    }
    expect(resumenCambio(columnas, s)).toEqual({ criterio: "Contenido", anterior: "Medio · 25", nuevo: "Alto · 40" })
  })

  it("sin criterio usa el total", () => {
    const s = {
      anterior: { porcentaje: 55, nota: 6, valoracion: null, resultado: null },
      propuesto: { porcentaje: 70, nota: 7.3, valoracion: null, resultado: null },
    }
    expect(resumenCambio(columnas, s)).toEqual({ criterio: null, anterior: "55 % · 6,0", nuevo: "70 % · 7,3" })
  })
})

describe("etiquetaTotal", () => {
  it("con nota nula muestra la valoración y el porcentaje", () => {
    expect(etiquetaTotal({ nota: null, porcentaje: 80, valoracion: "Alto" })).toBe("80 % · Alto")
    expect(etiquetaTotal({ nota: null, porcentaje: 80, valoracion: null })).toBe("80 %")
  })
})
