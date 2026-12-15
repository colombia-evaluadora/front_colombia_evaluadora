import { describe, expect, it } from "vitest"

import {
  marcaEstado,
  maximoEscala,
  posicion,
  rankingCompeticion,
} from "@/features/academic-management/reports/utils/estadistica-graficos"
import { abreviarPeriodo, etiquetarOpciones } from "@/features/academic-management/reports/utils/estadistica-titulo"
import { resolverVista,type EntradaVista } from "@/features/academic-management/reports/utils/estadistica-vista"

const base: EntradaVista = {
  forma: "TABLA",
  agrupar: "GRUPO",
  grupos: [1],
  periodos: [201],
  desglosar: false,
  niveles: 1,
  genero: false,
  estudiantes: false,
}
const vista = (cambios: Partial<EntradaVista>) => resolverVista({ ...base, ...cambios })

describe("resolverVista", () => {
  it("con dos períodos sigue siendo la tabla normal", () => {
    expect(vista({ periodos: [201, 202] })).toMatchObject({ tipo: "tabla", endpoint: "tabla" })
  })
  it("Incluir estudiantes separa la selección (tabla) del ranking de estudiantes", () => {
    expect(vista({ estudiantes: true })).toMatchObject({ tipo: "seleccion", endpoint: "ranking" })
    expect(vista({ estudiantes: true, forma: "RANKING_PROMEDIO" }).tipo).toBe("estudiantes")
  })
  it("por actividad usa su consulta, salvo en la caja", () => {
    expect(vista({ agrupar: "ACTIVIDAD", forma: "RANKING_REPROBACION" }).endpoint).toBe("actividades")
    expect(vista({ agrupar: "ACTIVIDAD", forma: "DIAGRAMA_CAJA" }).endpoint).toBe("caja")
    expect(vista({ agrupar: "ACTIVIDAD", forma: "GRAFICO" }).tipo).toBe("sinVista")
  })
})

describe("etiquetarOpciones", () => {
  const grupo = (nombre: string, sede: string) => ({
    tipo: "GRUPO" as const,
    id: 1,
    valor: null,
    nombre,
    padreId: null,
    extra: { sede },
    orden: 1,
  })
  it("antepone la sede solo cuando hay más de una", () => {
    expect(etiquetarOpciones([grupo("6°A", "Norte")], ["sede"])[0].nombre).toBe("6°A")
    expect(etiquetarOpciones([grupo("6°A", "Norte"), grupo("6°A", "Sur")], ["sede"])[1].nombre).toBe("Sur · 6°A")
  })
})

describe("abreviarPeriodo", () => {
  const periodo = {
    tipo: "PERIODO_EVALUACION" as const,
    id: 1,
    valor: null,
    nombre: "2027 · Periodo 1",
    padreId: null,
    extra: { nombreBase: "Periodo 1 · Sede Norte",abreviacion: "PE1" },
    orden: 1,
  }
  it("cambia el nombre por la abreviación y deja el desconocido", () => {
    expect(abreviarPeriodo([periodo], "Periodo 1")).toBe("PE1")
    expect(abreviarPeriodo([periodo], "Periodo 2")).toBe("Periodo 2")
  })
})

describe("gráficos", () => {
  it("máximo por formato y posición acotada", () => {
    expect(maximoEscala("DIEZ", [3])).toBe(10)
    expect(maximoEscala(null, [3.2])).toBe(4)
    expect(posicion(12, 10)).toBe(100)
  })
  it("puesto de competición", () => {
    expect(rankingCompeticion([5, 9, 9, null], (v) => v).map((r) => r.puesto)).toEqual([1, 1, 3, null])
  })
  it("marca de estado", () => {
    expect(marcaEstado("Ret")).toBe("(Ret)")
    expect(marcaEstado("(Ret)")).toBe("(Ret)")
    expect(marcaEstado(null)).toBe("")
  })
})
