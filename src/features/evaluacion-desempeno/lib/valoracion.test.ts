import { describe, expect, it } from "vitest"

import {
  calcularValoracion,
  calificacionFinal,
  competenciasIncompletas,
  esSegundaNoSatisfactoria,
  estadoPlan,
  nivelDe,
  promedioTipo,
  puedeCerrarPlan,
  redondear,
  resumenCierrePlan,
  type CompetenciaCalculo,
} from "@/features/evaluacion-desempeno/lib/valoracion"

const f = (puntaje: number | null, peso = 1): CompetenciaCalculo => ({ tipo: "FUNCIONAL", peso, puntaje })
const c = (puntaje: number | null, peso = 1): CompetenciaCalculo => ({ tipo: "COMPORTAMENTAL", peso, puntaje })

describe("calificación de una valoración (Regla 5)", () => {
  it("70 % funcional y 30 % comportamental: 0,70 · 85 + 0,30 · 75 = 82 (D.2.FIC.5)", () => {
    expect(calcularValoracion([f(88), f(82), c(75)])).toEqual({ promedioFuncional: 85, promedioComportamental: 75, calificacion: 82, completa: true })
  })

  it("pondera con el peso relativo de cada competencia dentro de su tipo", () => {
    // Gestión académica pesa 2 y Gestión administrativa 1 en el protocolo: (2 · 88 + 79) / 3 = 85.
    expect(promedioTipo([f(88, 2), f(79, 1), c(60)], "FUNCIONAL")).toBe(85)
    // El peso de un tipo no afecta al otro.
    expect(promedioTipo([f(88, 2), f(79, 1), c(72), c(78), c(75)], "COMPORTAMENTAL")).toBe(75)
    // La calificación usa los promedios sin redondear: 80 y 73,333… dan 78,00 exactos (Valoración I de Juan Ramírez).
    expect(calcularValoracion([f(80, 2), f(80, 1), c(72), c(74), c(74)])).toMatchObject({ promedioComportamental: 73.33, calificacion: 78 })
  })

  it("guarda la calificación con dos decimales: 0,70 · 52 + 0,30 · 58 = 53,80 (Sandra Pineda)", () => {
    expect(calcularValoracion([f(50, 2), f(56, 1), c(55), c(60), c(59)])).toMatchObject({ promedioFuncional: 52, promedioComportamental: 58, calificacion: 53.8 })
  })

  it("mientras falta un puntaje no hay calificación; los promedios siguen con lo escrito", () => {
    expect(calcularValoracion([f(88), f(null), c(75)])).toEqual({ promedioFuncional: 88, promedioComportamental: 75, calificacion: null, completa: false })
    expect(calcularValoracion([f(90), f(null), c(null)])).toEqual({ promedioFuncional: 90, promedioComportamental: null, calificacion: null, completa: false })
    expect(calcularValoracion([f(Number.NaN), c(70)]).promedioFuncional).toBeNull()
  })
})

describe("calificación final del ciclo", () => {
  it("pondera con los pesos del cronograma: Valoración I 78 (40 %) y final 82 (60 %) → 80 (D.2.FIC.5, D.2.DOC.1)", () => {
    expect(calificacionFinal([{ peso: 40, calificacion: 78 }, { peso: 60, calificacion: 82 }])).toBe(80)
  })

  it("redondea solo al final, no cada valoración", () => {
    // 0,4 · 78,4 + 0,6 · 82,4 = 80,8 → 81; redondeando antes (78 y 82) daría 80.
    expect(calificacionFinal([{ peso: 40, calificacion: 78.4 }, { peso: 60, calificacion: 82.4 }])).toBe(81)
    // Sandra Pineda: 0,4 · 56 + 0,6 · 53,8 = 54,68 → 55.
    expect(calificacionFinal([{ peso: 40, calificacion: 56 }, { peso: 60, calificacion: 53.8 }])).toBe(55)
  })

  it("con una sola valoración pesa 100 %; sin todas las calificaciones no hay final", () => {
    expect(calificacionFinal([{ peso: 100, calificacion: 89.5 }])).toBe(90)
    expect(calificacionFinal([{ peso: 40, calificacion: 78 }, { peso: 60, calificacion: null }])).toBeNull()
    expect(calificacionFinal([])).toBeNull()
  })

  it("redondea hacia arriba en el medio sin errores de coma flotante", () => {
    expect(redondear(0.7 * 85 + 0.3 * 75)).toBe(82)
    expect(redondear(1.005, 2)).toBe(1.01)
    expect(redondear(80.5)).toBe(81)
  })
})

describe("nivel de desempeño (escala de D.2.DOC.1)", () => {
  it("Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59", () => {
    expect([100, 90, 89, 60, 59, 1].map(nivelDe)).toEqual([
      "SOBRESALIENTE",
      "SOBRESALIENTE",
      "SATISFACTORIO",
      "SATISFACTORIO",
      "NO_SATISFACTORIO",
      "NO_SATISFACTORIO",
    ])
    expect(nivelDe(80)).toBe("SATISFACTORIO")
    expect(nivelDe(55)).toBe("NO_SATISFACTORIO")
    expect(nivelDe(null)).toBeNull()
    expect(nivelDe(0)).toBeNull()
  })

  it("avisa la segunda No satisfactoria consecutiva (D.2.FIC.15)", () => {
    expect(esSegundaNoSatisfactoria("NO_SATISFACTORIO", "NO_SATISFACTORIO")).toBe(true)
    expect(esSegundaNoSatisfactoria("NO_SATISFACTORIO", "SATISFACTORIO")).toBe(false)
    expect(esSegundaNoSatisfactoria("SATISFACTORIO", "NO_SATISFACTORIO")).toBe(false)
    expect(esSegundaNoSatisfactoria("NO_SATISFACTORIO", null)).toBe(false)
  })
})

describe("registrar una valoración", () => {
  it("cada competencia necesita puntaje de 1 a 100 y sustento de 20 a 1000", () => {
    const sustento = "Planea y evalúa con rúbricas comunes."
    expect(
      competenciasIncompletas([
        { nombre: "Gestión académica", puntaje: 88, sustento },
        { nombre: "Gestión administrativa", puntaje: null, sustento },
        { nombre: "Liderazgo", puntaje: 75, sustento: "Corto." },
        { nombre: "Comunicación", puntaje: 101, sustento },
      ]),
    ).toEqual(["Gestión administrativa", "Liderazgo", "Comunicación"])
  })
})

describe("plan de desarrollo", () => {
  it("se cierra solo con toda acción Cumplida o No cumplida (D.2.FIC.8a y 19)", () => {
    expect(puedeCerrarPlan([{ estado: "CUMPLIDA" }, { estado: "NO_CUMPLIDA" }])).toBe(true)
    expect(puedeCerrarPlan([{ estado: "CUMPLIDA" }, { estado: "EN_CURSO" }])).toBe(false)
    expect(puedeCerrarPlan([])).toBe(false)
  })

  it("queda Concertado cuando el evaluado acepta todas las acciones", () => {
    expect(estadoPlan([{ concertacion: "CONCERTADO" }, { concertacion: "EN_CONCERTACION" }], false)).toBe("EN_CONCERTACION")
    expect(estadoPlan([{ concertacion: "CONCERTADO" }], false)).toBe("CONCERTADO")
    expect(estadoPlan([{ concertacion: "CONCERTADO" }], true)).toBe("CERRADO")
    expect(estadoPlan([], false)).toBeNull()
  })

  it("resume el cierre: «3 acciones: 2 cumplidas y 1 no cumplida»", () => {
    expect(resumenCierrePlan([{ estado: "CUMPLIDA" }, { estado: "CUMPLIDA" }, { estado: "NO_CUMPLIDA" }])).toEqual({
      total: "3 acciones",
      detalle: "2 cumplidas y 1 no cumplida",
    })
    expect(resumenCierrePlan([{ estado: "CUMPLIDA" }])).toEqual({ total: "1 acción", detalle: "1 cumplida" })
  })
})
