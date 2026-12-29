import { describe, expect, it } from "vitest"

import {
  completarContexto,
  grupoLabel,
  opcionesEstudiantesRecuperacion,
  seleccionEstudiantes,
  unirConY,
} from "./contexto-actividad"

const grupos = [{ grupoId: 5, gradoId: 1, gradoNombre: "Tercero", grupoCodigo: "301", grupoNombre: "Grupo 301" }]
const pares = [{ gradoId: 1, gradoNombre: "Tercero", asignaturaId: 9, asignaturaNombre: "Matemáticas" }]
const vacio = { gradoId: undefined, grupoId: undefined, asignaturaId: undefined, grado: "", asignatura: "" }

describe("contexto-actividad", () => {
  it("une nombres y elige la etiqueta del grupo", () => {
    expect(unirConY(["A", "B", "C"])).toBe("A, B y C")
    expect(grupoLabel({ grupoCodigo: "", grupoNombre: "G" })).toBe("G")
  })

  it("completa el grupo, el grado o ambos según lo que falte", () => {
    expect(completarContexto({ ...vacio, gradoId: 1 }, grupos, [], pares)).toEqual({ grupoId: 5, grupo: "301" })
    expect(completarContexto({ ...vacio, gradoId: 1, grupoId: 5 }, grupos, [], pares)).toBeNull()
    expect(completarContexto({ ...vacio, grupoId: 5 }, grupos, [], pares)).toEqual({ gradoId: 1, grado: "Tercero" })
    expect(completarContexto({ ...vacio, asignaturaId: 9 }, grupos, [], pares)).toEqual({ gradoId: 1, grado: "Tercero" })
    expect(completarContexto({ ...vacio, grado: " tercero ", asignatura: "MATEMÁTICAS" }, grupos, [], pares)).toEqual({
      gradoId: 1,
      asignaturaId: 9,
      grupoId: 5,
      grupo: "301",
    })
  })

  it("sin modalidad no hay opciones de recuperación", () => {
    expect(opcionesEstudiantesRecuperacion("", undefined)).toEqual([])
  })

  it("«todos» del grupo principal equivale a todo el grupo", () => {
    expect(seleccionEstudiantes([1, 2], false, [1, 2])).toEqual({ matriculasIds: [], asignarTodoElGrupo: true })
    expect(seleccionEstudiantes([1, 9], false, [1, 2])).toEqual({ matriculasIds: [1], asignarTodoElGrupo: false })
    expect(seleccionEstudiantes([7], true, [1, 2])).toEqual({ matriculasIds: [7], asignarTodoElGrupo: false })
  })
})

describe("completarContexto con varios grupos del grado (Regla 23)", () => {
  const dos = [...grupos, { grupoId: 6, gradoId: 1, gradoNombre: "Tercero", grupoCodigo: "302", grupoNombre: "Grupo 302" }]

  it("no elige grupo por el docente", () => {
    expect(completarContexto({ ...vacio, gradoId: 1 }, dos, [], pares)).toBeNull()
  })
})
