import { describe, expect, it } from "vitest"

import type { FilaTablaEstadistica } from "@/features/academic-management/reports/api/types/estadistica"
import {
  aplanarArbol,
  armarArbol,
  columnasValoracion,
  formatoCantidadPct,
  formatoPromedio,
  nivelesEfectivos,
  nivelesMaximos,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

const rotulos = { area: "Asignatura", ejecucion: "Actividad", ejecucionPlural: "Actividades", instrumento: "Unidad" }

function fila(nivel: number, etiquetas: (string | null)[], extra: Partial<FilaTablaEstadistica> = {}): FilaTablaEstadistica {
  return {
    nivel,
    etiquetas: [etiquetas[0] ?? null, etiquetas[1] ?? null, etiquetas[2] ?? null],
    n: 10,
    promedio: 7.25,
    esNumerico: true,
    promedioValoracion: null,
    promedioSimbolo: null,
    distribucion: [],
    conPerdidas: 0,
    sinPerdidas: 0,
    pctAprobacion: null,
    pctReprobacion: null,
    porGenero: [],
    rotulos,
    ...extra,
  }
}

describe("formatoCantidadPct", () => {
  it("une cantidad y porcentaje", () => {
    expect(formatoCantidadPct({ cantidad: 4, porcentaje: 12.5 })).toBe("4 · 13 %")
  })
  it("sin tramo muestra cero", () => {
    expect(formatoCantidadPct(undefined)).toBe("0 · 0 %")
  })
})

describe("formatoPromedio", () => {
  it("numérico con coma decimal", () => {
    expect(formatoPromedio(fila(1, ["A"]))).toBe("7,25")
  })
  it("no numérico muestra la valoración", () => {
    expect(formatoPromedio(fila(1, ["A"], { esNumerico: false, promedio: null, promedioValoracion: "Alto" }))).toBe("Alto")
  })
})

describe("armarArbol y aplanarArbol", () => {
  const filas = [
    fila(1, ["Básica"]),
    fila(2, ["Básica", "Sexto"]),
    fila(2, ["Básica", "Séptimo"]),
    fila(1, ["Media"]),
    fila(2, ["Media", "Décimo"]),
    fila(0, [null]),
  ]

  it("separa el total y cuelga cada nivel de su padre", () => {
    const { raices, total } = armarArbol(filas)
    expect(total?.nivel).toBe(0)
    expect(raices.map((r) => r.fila.etiquetas[0])).toEqual(["Básica", "Media"])
    expect(raices[0].hijos.map((h) => h.fila.etiquetas[1])).toEqual(["Sexto", "Séptimo"])
  })

  it("cuelga cada hijo de su padre aunque lleguen intercalados", () => {
    const { raices } = armarArbol([filas[0], filas[3], filas[1], filas[4]])
    expect(raices.map((r) => r.hijos.map((h) => h.fila.etiquetas[1]))).toEqual([["Sexto"], ["Décimo"]])
  })

  it("oculta los hijos de un nodo cerrado", () => {
    const { raices } = armarArbol(filas)
    const visibles = aplanarArbol(raices, new Set([raices[0].clave]))
    expect(visibles.map((v) => v.nodo.fila.etiquetas.filter(Boolean).at(-1))).toEqual(["Básica", "Media", "Décimo"])
    expect(visibles[0]).toMatchObject({ abierto: false, tieneHijos: true, profundidad: 0 })
    expect(visibles[2].profundidad).toBe(1)
  })
})

describe("columnasValoracion", () => {
  it("une las valoraciones conservando el orden de la escala", () => {
    const d = (...v: string[]) => v.map((valoracion) => ({ valoracion, cantidad: 1, porcentaje: 10 }))
    const cols = columnasValoracion([
      fila(1, ["A"], { distribucion: d("Superior", "Básico") }),
      fila(1, ["B"], { distribucion: d("Superior", "Alto", "Básico", "Bajo") }),
    ])
    expect(cols).toEqual(["Superior", "Alto", "Básico", "Bajo"])
  })
})

describe("niveles", () => {
  it("máximo desde el extra de la opción", () => {
    expect(nivelesMaximos({ max_niveles: 3 })).toBe(3)
    expect(nivelesMaximos(undefined)).toBe(1)
  })
  it("acota los niveles elegidos", () => {
    expect(nivelesEfectivos(undefined, 2)).toBe(2)
    expect(nivelesEfectivos(0, 2)).toBe(1)
    expect(nivelesEfectivos(9, 2)).toBe(2)
  })
})
