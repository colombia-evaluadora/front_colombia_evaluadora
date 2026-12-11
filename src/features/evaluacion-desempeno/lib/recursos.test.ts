import { describe, expect, it } from "vitest"

import {
  plazoVencido,
  problemaDecisionSolicitud,
  problemasAjuste,
  vistaPreviaAjuste,
  type ValoracionAjuste,
} from "@/features/evaluacion-desempeno/lib/recursos"

/** La valoración de Luisa Duarte tal como la dibuja D.3.REC.4 (cuatro competencias): I 78,0 y final 69,9 → 73. */
const valoraciones: ValoracionAjuste[] = [
  {
    id: 1,
    nombre: "Valoración I",
    peso: 40,
    competencias: [
      { id: 1, nombre: "Gestión académica", tipo: "FUNCIONAL", peso: 2, puntaje: 81 },
      { id: 2, nombre: "Gestión administrativa", tipo: "FUNCIONAL", peso: 1, puntaje: 81 },
      { id: 3, nombre: "Trabajo en equipo", tipo: "COMPORTAMENTAL", peso: 1, puntaje: 72 },
      { id: 4, nombre: "Liderazgo", tipo: "COMPORTAMENTAL", peso: 1, puntaje: 70 },
    ],
  },
  {
    id: 2,
    nombre: "Valoración final",
    peso: 60,
    competencias: [
      { id: 1, nombre: "Gestión académica", tipo: "FUNCIONAL", peso: 2, puntaje: 74 },
      { id: 2, nombre: "Gestión administrativa", tipo: "FUNCIONAL", peso: 1, puntaje: 68 },
      { id: 3, nombre: "Trabajo en equipo", tipo: "COMPORTAMENTAL", peso: 1, puntaje: 55 },
      { id: 4, nombre: "Liderazgo", tipo: "COMPORTAMENTAL", peso: 1, puntaje: 75 },
    ],
  },
]

describe("plazoVencido (D.3.REC.1)", () => {
  it("solo el recurso Presentado después del día en que vencía", () => {
    expect(plazoVencido({ estado: "PRESENTADO", resolverHasta: "2026-12-03", hoy: "2026-12-04" })).toBe(true)
    // Vence a las 11:59 p. m.: el mismo día aún no está vencido.
    expect(plazoVencido({ estado: "PRESENTADO", resolverHasta: "2026-12-04", hoy: "2026-12-04" })).toBe(false)
    expect(plazoVencido({ estado: "RESUELTO", resolverHasta: "2026-11-01", hoy: "2026-12-04" })).toBe(false)
    expect(plazoVencido({ estado: "PRESENTADO", resolverHasta: null, hoy: "2026-12-04" })).toBe(false)
  })
})

describe("vistaPreviaAjuste (D.3.REC.4)", () => {
  it("las cifras del prototipo: 69,9 → 74,4, 73 → 76 y Satisfactorio → Satisfactorio", () => {
    const v = vistaPreviaAjuste(valoraciones, { 2: { 3: 85 } })
    expect(v.valoraciones).toEqual([
      { id: 1, nombre: "Valoración I", antes: 78, despues: 78, ajustada: false },
      { id: 2, nombre: "Valoración final", antes: 69.9, despues: 74.4, ajustada: true },
    ])
    expect([v.finalAntes, v.finalDespues, v.nivelAntes, v.nivelDespues]).toEqual([73, 76, "SATISFACTORIO", "SATISFACTORIO"])
  })

  it("sin ajustes queda igual; con un puntaje sin escribir, lo que depende de él queda vacío", () => {
    expect(vistaPreviaAjuste(valoraciones, {}).finalDespues).toBe(73)
    const v = vistaPreviaAjuste(valoraciones, { 2: { 3: null } })
    expect(v.valoraciones[1].despues).toBeNull()
    expect(v.finalDespues).toBeNull()
    expect(v.nivelDespues).toBeNull()
  })

  it("el nivel cambia si la final cruza el umbral", () => {
    const v = vistaPreviaAjuste(valoraciones, { 2: { 1: 30, 2: 30 } })
    expect(v.nivelDespues).toBe("NO_SATISFACTORIO")
  })
})

describe("problemasAjuste (D.3.REC.4)", () => {
  const competencias = (cambios: Record<number, [number | null, string]>) =>
    valoraciones[1].competencias.map((c) => ({ id: c.id, puntaje: cambios[c.id]?.[0] ?? c.puntaje, sustento: cambios[c.id]?.[1] ?? "" }))

  it("acepta un ajuste con su sustento", () => {
    expect(problemasAjuste(valoraciones, [{ valoracionId: 2, competencias: competencias({ 3: [85, "El acta de las jornadas de planeación acredita su participación."] }) }])).toEqual([])
  })

  it("pide de una a tres valoraciones", () => {
    expect(problemasAjuste(valoraciones, [])[0].mensaje).toBe("Elija de una a 3 valoraciones para ajustar.")
  })

  it("puntaje de 1 a 100 y sustento en cada competencia que cambia, con su lugar", () => {
    const p = problemasAjuste(valoraciones, [{ valoracionId: 2, competencias: competencias({ 1: [0, ""], 3: [85, "corto"] }) }])
    expect(p.map((x) => [x.competencia, x.campo, x.mensaje])).toEqual([
      [0, "puntaje", "El puntaje ajustado de Gestión académica va de 1 a 100."],
      [2, "sustento", "El sustento del ajuste de Trabajo en equipo va de 20 a 1000 caracteres."],
    ])
    expect(problemasAjuste(valoraciones, [{ valoracionId: 2, competencias: competencias({ 3: [85, ""] }) }])[0].mensaje).toBe(
      "Escriba el sustento del ajuste de Trabajo en equipo.",
    )
  })

  it("con los mismos puntajes no hay ajuste: la decisión es Confirma", () => {
    expect(problemasAjuste(valoraciones, [{ valoracionId: 2, competencias: competencias({}) }])[0].mensaje).toMatch(/Confirma la evaluación/)
  })
})

describe("problemaDecisionSolicitud (D.3.SOL.2)", () => {
  const base = { evaluadorAnteriorId: 10, evaluadoId: 20 }
  it("Aceptada pide un sustituto que no sea el evaluador anterior ni el evaluado", () => {
    expect(problemaDecisionSolicitud({ ...base, decision: "", sustitutoId: null })).toBe("Elija la decisión.")
    expect(problemaDecisionSolicitud({ ...base, decision: "ACEPTADA", sustitutoId: null })).toBe("Elija el evaluador sustituto.")
    expect(problemaDecisionSolicitud({ ...base, decision: "ACEPTADA", sustitutoId: 10 })).toMatch(/evaluador anterior/)
    expect(problemaDecisionSolicitud({ ...base, decision: "ACEPTADA", sustitutoId: 20 })).toMatch(/evaluado/)
    expect(problemaDecisionSolicitud({ ...base, decision: "ACEPTADA", sustitutoId: 30 })).toBeNull()
  })
  it("Rechazada no lleva sustituto", () => {
    expect(problemaDecisionSolicitud({ ...base, decision: "RECHAZADA", sustitutoId: null })).toBeNull()
  })
})
