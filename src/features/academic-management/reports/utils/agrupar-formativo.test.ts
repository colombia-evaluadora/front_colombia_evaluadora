import { describe, expect, it } from "vitest"

import type { FilaFormativa } from "@/features/academic-management/reports/api/types/formativo"
import {
  agruparFormativo,
  agruparPorPeriodo,
  avisosDesactualizadas,
  estadoDelPeriodo,
  estadoSeleccion,
  objetivosDeSeleccion,
} from "@/features/academic-management/reports/utils/agrupar-formativo"

function fila(parcial: Partial<FilaFormativa>): FilaFormativa {
  return {
    matriculaId: 1,
    estudiante: "Ana Ruiz",
    documento: null,
    periodoId: 10,
    periodoNombre: "Período 1",
    estadoPeriodo: "Cerrado",
    evidenciasPeriodo: 0,
    ultimaActualizacionPeriodo: null,
    asignaturaId: null,
    asignatura: null,
    unidadId: null,
    unidad: null,
    actividadId: null,
    actividad: null,
    observacion: null,
    momento: null,
    momentoNombre: null,
    evidencias: 0,
    archivos: [],
    enlace: null,
    actualizadoEn: null,
    estadoMatricula: null,
    estadoObservacion: null,
    estadoObservacionAsignatura: null,
    ...parcial,
  }
}

const actividad = (actividadId: number, asignaturaId: number, estadoArea: string) =>
  fila({
    asignaturaId,
    asignatura: `Área ${asignaturaId}`,
    actividadId,
    actividad: `Actividad ${actividadId}`,
    estadoObservacionAsignatura: estadoArea,
  })

describe("agruparFormativo", () => {
  it("agrupa por estudiante y período, áreas y actividades sin repetir", () => {
    const [ana] = agruparFormativo([
      actividad(1, 5, "Definida"),
      actividad(2, 5, "Definida"),
      actividad(2, 5, "Definida"),
      actividad(3, 6, "Pendiente por definir"),
    ])
    expect(ana.areas.map((a) => [a.asignaturaId, a.registros.length])).toEqual([
      [5, 2],
      [6, 1],
    ])
  })

  it("un estudiante sin registros queda con una fila y sin áreas", () => {
    const [sara] = agruparFormativo([fila({ matriculaId: 2, estudiante: "Sara", estadoObservacion: "Desactualizada" })])
    expect(sara.areas).toEqual([])
    expect(sara.estadoObservacion).toBe("Desactualizada")
  })

  it("el estado del estudiante toma lo peor de sus áreas", () => {
    const definida = agruparFormativo([actividad(1, 5, "Definida"), actividad(2, 6, "Definida")])[0]
    const pendiente = agruparFormativo([actividad(1, 5, "Definida"), actividad(2, 6, "Pendiente por definir")])[0]
    const vieja = agruparFormativo([actividad(1, 5, "Pendiente por definir"), actividad(2, 6, "Desactualizada")])[0]
    expect([definida, pendiente, vieja].map((e) => e.estadoObservacion)).toEqual([
      "Definida",
      "Pendiente por definir",
      "Desactualizada",
    ])
  })
})

describe("agruparPorPeriodo", () => {
  it("separa un bloque por período", () => {
    const estudiantes = agruparFormativo([
      fila({ periodoId: 10 }),
      fila({ periodoId: 20, periodoNombre: "Período 2" }),
      fila({ matriculaId: 2, periodoId: 10 }),
    ])
    expect(agruparPorPeriodo(estudiantes).map((p) => [p.periodoId, p.estudiantes.length])).toEqual([
      [10, 2],
      [20, 1],
    ])
  })
})

describe("estadoDelPeriodo", () => {
  it("Cerrado manda sobre Abierto y este sobre Sin registros", () => {
    const con = (...estados: string[]) =>
      agruparFormativo(estados.map((estadoPeriodo, i) => fila({ matriculaId: i + 1, estadoPeriodo })))
    expect(estadoDelPeriodo(con("Sin registros", "Cerrado"))).toBe("Cerrado")
    expect(estadoDelPeriodo(con("Sin registros", "Abierto"))).toBe("Abierto")
    expect(estadoDelPeriodo(con("Sin registros"))).toBe("Sin registros")
  })
})

describe("objetivosDeSeleccion", () => {
  const estudiantes = agruparFormativo([
    actividad(1, 5, "Definida"),
    actividad(2, 6, "Definida"),
    fila({ matriculaId: 2, estudiante: "Sara" }),
    fila({ matriculaId: 3, estudiante: "Luis" }),
  ])

  it("una propuesta por área y, sin áreas, la transversal", () => {
    const objetivos = objetivosDeSeleccion(estudiantes, new Set([1, 2]))
    expect(objetivos.map((o) => [o.matriculaId, o.asignaturaId])).toEqual([
      [1, 5],
      [1, 6],
      [2, null],
    ])
  })

  it("ignora a quien no está seleccionado", () => {
    expect(objetivosDeSeleccion(estudiantes, new Set())).toEqual([])
  })
})

describe("estadoSeleccion", () => {
  it("distingue ninguno, parcial y todos", () => {
    expect([estadoSeleccion(3, 0), estadoSeleccion(3, 2), estadoSeleccion(3, 3), estadoSeleccion(0, 0)]).toEqual([
      "ninguno",
      "parcial",
      "todos",
      "ninguno",
    ])
  })
})

describe("avisosDesactualizadas", () => {
  it("una línea por estudiante y área desactualizada", () => {
    const estudiantes = agruparFormativo([actividad(1, 5, "Desactualizada"), actividad(2, 6, "Definida")])
    expect(avisosDesactualizadas(estudiantes)).toEqual([
      { estudiante: "Ana Ruiz", area: "Área 5", periodo: "Período 1" },
    ])
  })
})
