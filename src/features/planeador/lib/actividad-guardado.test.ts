import { describe, expect, it } from "vitest"

import type { SetEstudiantesResult } from "@/features/planeador/api/mutations/set-estudiantes-actividad"
import {
  avisoRecursosOmitidos,
  construirAvisoEstudiantes,
  crearActividadInicial,
  esErrorQuitarEstudianteConAplicacion,
  mensajeActividadActualizada,
  mensajeCreadaConFallos,
  mensajeQuitarEstudianteConRegistro,
} from "./actividad-guardado"

describe("actividad-guardado", () => {
  it("resume afectados de adaptación y avisos PIAR", () => {
    const vacio = { afectadosAdaptacion: [], avisosPiar: [] } as unknown as SetEstudiantesResult
    expect(construirAvisoEstudiantes(vacio)).toBe("")
    const conAvisos = {
      afectadosAdaptacion: [{ estudiante: "Ana" }],
      avisosPiar: [{ estudiante: "Luis" }],
    } as unknown as SetEstudiantesResult
    const texto = construirAvisoEstudiantes(conAvisos)
    expect(texto).toContain("Ana también salió(salieron)")
    expect(texto).toContain("Luis tiene(n) discapacidad")
  })

  it("detecta el rechazo por registro de aplicación", () => {
    expect(esErrorQuitarEstudianteConAplicacion("Tiene un registro de aplicación de una adaptación")).toBe(true)
    expect(esErrorQuitarEstudianteConAplicacion("otro error")).toBe(false)
  })

  it("arma los mensajes de éxito y de fallos", () => {
    expect(avisoRecursosOmitidos([])).toBe("")
    expect(avisoRecursosOmitidos(["A", "B"])).toContain("A, B.")
    expect(mensajeActividadActualizada("Aviso.", "", "")).toBe("Actividad actualizada correctamente. Aviso.")
    expect(mensajeCreadaConFallos(["x", "y"])).toBe(
      "La actividad se creó, pero no se pudo guardar x; ni y. Revísala y vuelve a guardar.",
    )
  })

  it("bloquea quitar a un estudiante con registro de aplicación", () => {
    const conRegistro = [{ matriculaId: 7, nombre: "Ana" }]
    expect(mensajeQuitarEstudianteConRegistro({ matriculasIds: [1], asignarTodoElGrupo: false }, conRegistro)).toBe(
      "Ana tiene un registro de aplicación de una adaptación de esta actividad. Para quitar al estudiante, trate primero ese registro en Seguimiento de adaptaciones.",
    )
    expect(mensajeQuitarEstudianteConRegistro({ matriculasIds: [1, 7], asignarTodoElGrupo: false }, conRegistro)).toBeNull()
    expect(mensajeQuitarEstudianteConRegistro({ matriculasIds: [], asignarTodoElGrupo: true }, conRegistro)).toBeNull()
    expect(mensajeQuitarEstudianteConRegistro({ matriculasIds: [], asignarTodoElGrupo: false }, undefined)).toBeNull()
  })

  it("aplica fechas a la actividad inicial", () => {
    const base = crearActividadInicial(undefined, "2026-03-02", "2026-03-06")
    expect(base.fechaInicio).toBe("2026-03-02")
    expect(base.fechaCierre).toBe("2026-03-06")
  })
})
