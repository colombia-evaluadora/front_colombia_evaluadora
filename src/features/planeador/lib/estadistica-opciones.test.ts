import { describe, expect, it } from "vitest"

import { toOpcion } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import { rutaEstadistica, estadisticaKeys } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import { OPCIONES_PLANEADOR_ESTADISTICA } from "@/mocks/db/planeador-estadistica"
import { rankingEstadisticaMock } from "@/mocks/db/planeador-estadistica"

import { repartirOpciones } from "@/features/planeador/lib/estadistica-opciones"

const opciones = OPCIONES_PLANEADOR_ESTADISTICA.map((o) => toOpcion(o as Parameters<typeof toOpcion>[0]))

describe("repartirOpciones", () => {
  it("reparte períodos, grupos, agrupación y formas de mostrar por orden", () => {
    const r = repartirOpciones(opciones)
    expect(r.periodos.map((p) => p.nombre)).toEqual(["PE1", "PE2"])
    expect(r.grupos.map((g) => g.nombre)).toEqual(["6°A", "6°B"])
    expect(r.agrupar?.valor).toBe("ACTIVIDAD")
    expect(r.mostrar.map((m) => m.valor)).toEqual(["TABLA", "RANKING_REPROBACION", "DIAGRAMA_CAJA"])
  })

  it("muestra la tabla sin elección y respeta una elección válida", () => {
    expect(repartirOpciones(opciones).forma?.valor).toBe("TABLA")
    expect(repartirOpciones(opciones, "DIAGRAMA_CAJA").forma?.valor).toBe("DIAGRAMA_CAJA")
    expect(repartirOpciones(opciones, "NO_EXISTE").forma?.valor).toBe("TABLA")
  })

  it("sin opciones no hay forma ni agrupación", () => {
    const r = repartirOpciones([])
    expect(r.forma).toBeUndefined()
    expect(r.agrupar).toBeUndefined()
  })
})

describe("estadística del Planeador: ruta y clave", () => {
  it("la tabla de actividades es `actividad` en el Planeador y `actividades` en Informes", () => {
    expect(rutaEstadistica("planeador", "actividades")).toBe("/planeador/estadistica/actividad")
    expect(rutaEstadistica("informes", "actividades")).toBe("/informes/estadistica/actividades")
    expect(rutaEstadistica("planeador", "caja")).toBe("/planeador/estadistica/caja")
  })

  it("la clave de Informes no cambia y la del Planeador cuelga de su raíz", () => {
    expect(estadisticaKeys.vista("caja", {})[0]).toBe("informes")
    expect(estadisticaKeys.vista("caja", {}, "planeador").slice(0, 2)).toEqual(["planeador", "estadistica"])
  })
})

describe("ranking de actividades por reprobación (mock)", () => {
  it("ordena de mayor a menor reprobación con puesto de competición", () => {
    const filas = rankingEstadisticaMock([501])
    expect(filas.map((f) => f.etiqueta)).toEqual(["Evaluación escrita", "Taller de fracciones", "Exposición oral"])
    expect(filas.map((f) => f.puesto)).toEqual([1, 2, 3])
  })
})
