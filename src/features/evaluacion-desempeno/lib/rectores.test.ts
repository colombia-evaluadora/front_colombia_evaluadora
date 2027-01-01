import { describe, expect, it } from "vitest"

import type { EvaluacionRector } from "@/features/evaluacion-desempeno/api/types"
import { accionEvaluador, avisoAsignacion, pendienteDeEvaluador } from "@/features/evaluacion-desempeno/lib/rectores"

const rector = (p: Partial<EvaluacionRector>): EvaluacionRector => ({
  idEvaluacion: 1,
  rector: "Marta Ruiz",
  establecimientoId: 12,
  establecimiento: "IE Central",
  evaluadorId: null,
  evaluador: null,
  estado: "EN_SEGUIMIENTO",
  ...p,
})

describe("evaluador de rectores", () => {
  it("sin evaluador se asigna; con evaluador se reasigna", () => {
    expect(accionEvaluador(rector({}))).toEqual({ reasignar: false, habilitada: true })
    expect(accionEvaluador(rector({ evaluadorId: 88 }))).toEqual({ reasignar: true, habilitada: true })
    expect(accionEvaluador(rector({ evaluadorId: 88, estado: "EN_RECURSO" }))).toEqual({ reasignar: true, habilitada: true })
  })

  it("no ofrece cambios en evaluaciones terminadas o excluidas", () => {
    expect(accionEvaluador(rector({ evaluadorId: 88, estado: "EN_FIRME" })).habilitada).toBe(false)
    expect(accionEvaluador(rector({ estado: "EXCLUIDA" })).habilitada).toBe(false)
    expect(pendienteDeEvaluador(rector({ estado: "EXCLUIDA" }))).toBe(false)
    expect(pendienteDeEvaluador(rector({ evaluadorId: 88 }))).toBe(false)
  })

  it("solo confirma lo que cambió", () => {
    expect(avisoAsignacion(0, 1).variant).toBe("error")
    expect(avisoAsignacion(1, 3)).toEqual({ mensaje: "Evaluador asignado a 1 de 3 rectores; los demás no estaban pendientes de evaluador.", variant: "warning" })
    expect(avisoAsignacion(1, 1)).toEqual({ mensaje: "Evaluador de rectores asignado.", variant: "success" })
  })
})
