import { describe, expect, it } from "vitest"

import type { FilaTablaEstadistica, FilaTransicion } from "@/features/academic-management/reports/api/types/estadistica"
import {
  aplanarArbol,
  armarArbol,
  cabeceraAgrupacion,
  cabecerasTransicion,
  columnasValoracion,
  formatoCantidadPct,
  formatoPromedio,
  formatoPromedioTransicion,
  nivelesEfectivos,
  nivelesMaximos,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

const rotulos = { area: "Asignatura", ejecucion: "Actividad", ejecucionPlural: "Actividades", instrumento: "Unidad" }

function fila(nivel: number, etiquetas: (string | null)[], extra: Partial<FilaTablaEstadistica> = {}): FilaTablaEstadistica {
  return {
    nivel,
    etiquetas,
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
    pctTransicion: null,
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

describe("transición", () => {
  const t = (extra: Partial<FilaTransicion> = {}): FilaTransicion => ({
    grupoId: 1,
    grupo: "6°A",
    periodoInicial: "Período 1",
    periodoFinal: "Período 2",
    n: 32,
    promedioInicial: 7.4,
    promedioFinal: 7.6,
    promedioInicialPct: 74,
    promedioFinalPct: 76,
    esNumerico: true,
    noAprobatorios: 6,
    pasan: 4,
    pctTransicion: 66.67,
    ...extra,
  })
  const abreviar = (nombre: string) => nombre.replace("Período ", "PE")

  it("nombra los períodos cuando todos los grupos comparan los mismos", () => {
    expect(cabecerasTransicion([t(), t()], abreviar, true)).toEqual({
      promedioInicial: "Promedio PE1",
      promedioFinal: "Promedio PE2",
      noAprobatorios: "No aprob. en PE1",
    })
  })
  it("con más de dos períodos no atribuye la suma de pares al primero", () => {
    expect(cabecerasTransicion([t()], abreviar, false).noAprobatorios).toBe("No aprobatorios")
  })
  it("con períodos distintos por grupo usa primero y último", () => {
    expect(cabecerasTransicion([t(), t({ periodoInicial: "Período 3" })], abreviar, true)).toMatchObject({
      promedioInicial: "Prom. primer período",
      noAprobatorios: "No aprobatorios",
    })
  })
  it("con escala no numérica el promedio sale en %", () => {
    expect(formatoPromedioTransicion(t(), "final")).toBe("7,6")
    expect(formatoPromedioTransicion(t({ esNumerico: false, promedioFinal: null }), "final")).toBe("76 %")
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

describe("armarArbol con seis niveles", () => {
  it("cuelga hasta el grupo", () => {
    const cadena = ["IE", "Sede", "Mañana", "Primaria", "Sexto", "6°A"]
    let { raices: nodos } = armarArbol(cadena.map((_, i) => fila(i + 1, cadena.slice(0, i + 1))))
    for (let i = 0; i < 5; i++) nodos = nodos[0].hijos
    expect(nodos[0].fila.etiquetas.at(-1)).toBe("6°A")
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

describe("cabeceraAgrupacion", () => {
  it("sin desglose es el nombre de la agrupación", () => {
    expect(cabeceraAgrupacion("NIVEL", "Nivel de enseñanza", false, 3)).toBe("Nivel de enseñanza")
  })
  it("en desglose encadena los niveles mostrados", () => {
    expect(cabeceraAgrupacion("NIVEL", "Nivel de enseñanza", true, 2)).toBe("Nivel › Grado")
    expect(cabeceraAgrupacion("NIVEL", "Nivel de enseñanza", true, 3)).toBe("Nivel › Grado › Grupo")
    expect(cabeceraAgrupacion("AREA", "Dimensión", true, 3)).toBe("Dimensión › Grado › Grupo")
  })
  it("sede y jornada pasan por nivel antes de grado", () => {
    expect(cabeceraAgrupacion("SEDE", "Sede", true, 5)).toBe("Sede › Jornada › Nivel › Grado › Grupo")
    expect(cabeceraAgrupacion("JORNADA", "Jornada", true, 4)).toBe("Jornada › Nivel › Grado › Grupo")
  })
  it("período y establecimiento llegan hasta el grupo", () => {
    expect(cabeceraAgrupacion("PERIODO_EVALUACION", "Período", true, 3)).toBe("Período › Grado › Grupo")
    expect(cabeceraAgrupacion("ESTABLECIMIENTO", "Establecimiento", true, 6)).toBe(
      "Establecimiento › Sede › Jornada › Nivel › Grado › Grupo",
    )
  })
})

describe("niveles", () => {
  it("máximo desde el extra de la opción", () => {
    expect(nivelesMaximos({ max_niveles: 3 })).toBe(3)
    expect(nivelesMaximos(undefined)).toBe(1)
  })
  it("acota los niveles elegidos", () => {
    expect(nivelesEfectivos(undefined, 5)).toBe(2)
    expect(nivelesEfectivos(undefined, 1)).toBe(1)
    expect(nivelesEfectivos(0, 2)).toBe(1)
    expect(nivelesEfectivos(9, 2)).toBe(2)
  })
})
