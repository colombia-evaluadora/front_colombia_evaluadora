import { describe, expect, it } from "vitest"

import {
  badgePorDecidir,
  textoAprobarNotas,
  textoModoCalculo,
  textoRechazarNotas,
  tipoLegibleSolicitud,
  tituloDecisionNotas,
} from "@/features/planeador/lib/aprobacion-recuperacion"

describe("badgePorDecidir", () => {
  it("con notas pendientes es de aviso", () => {
    expect(badgePorDecidir(2, 3)).toEqual({ texto: "2 de 3 por decidir", pendiente: true })
  })

  it("sin notas por decidir es neutral", () => {
    expect(badgePorDecidir(0, 3)).toEqual({ texto: "Sin notas por decidir", pendiente: false })
  })
})

describe("tipoLegibleSolicitud", () => {
  it("usa el rótulo del tipo conocido", () => {
    expect(tipoLegibleSolicitud("RECUPERACION_HABILITACION", "x")).toBe("Recuperación · Habilitación de nota final")
  })

  it("un tipo nuevo saca la parte tras « - » del nombre", () => {
    expect(tipoLegibleSolicitud("RECUPERACION_OTRA", "Recuperación - Otra cosa")).toBe("Recuperación · Otra cosa")
  })
})

describe("textoModoCalculo", () => {
  it("ponderado con tope", () => {
    expect(textoModoCalculo({ calculo: "PONDERADO", aplicacion: "COMPUTAR", notaMaxima: 3, ponderacion: 50 }, false)).toBe(
      "Modo de cálculo: Ponderar (50 % la nota original y 50 % la de recuperación), con 3,0 como tope. Cada nota se aplica a la Nota final al aprobarla.",
    )
  })

  it("promediado sin tope en un refuerzo apunta a la actividad original", () => {
    expect(textoModoCalculo({ calculo: "PROMEDIADO", aplicacion: "COMPUTAR", notaMaxima: null, ponderacion: null }, true)).toBe(
      "Modo de cálculo: Promediar la nota original y la de recuperación. Cada nota se aplica al resultado de la actividad original al aprobarla.",
    )
  })

  it("sin modo conocido no hay texto", () => {
    expect(textoModoCalculo(null, false)).toBeNull()
  })
})

describe("diálogos de decisión por lote", () => {
  it("título en singular y plural", () => {
    expect(tituloDecisionNotas("aprobar", 1)).toBe("Aprobar 1 nota")
    expect(tituloDecisionNotas("rechazar", 2)).toBe("Rechazar 2 notas")
  })

  it("la coletilla depende de cuántas ya estaban aprobadas", () => {
    expect(textoAprobarNotas(2, 1, false)).toBe(
      "Se aprobarán las 2 notas que siguen por decidir. Cada nota se aplica a la Nota final desde ese momento; la ya aprobada no cambia.",
    )
    expect(textoAprobarNotas(1, 0, false)).toBe(
      "Se aprobará la nota que sigue por decidir. La nota se aplica a la Nota final desde ese momento.",
    )
    expect(textoAprobarNotas(2, 2, false)).toContain("las ya aprobadas no cambian")
  })

  it("rechazar concuerda en número", () => {
    expect(textoRechazarNotas(2)).toMatch(/^Las 2 notas que siguen por decidir no se integrarán/)
    expect(textoRechazarNotas(1)).toMatch(/^La nota que sigue por decidir no se integrará/)
  })
})
