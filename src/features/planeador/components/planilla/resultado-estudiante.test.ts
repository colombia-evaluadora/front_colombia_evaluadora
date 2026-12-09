import { describe, expect, it } from "vitest"

import {
  describirCambioCriterio,
  detalleCapturado,
  etiquetaEstadoResultado,
} from "@/features/planeador/components/planilla/resultado-estudiante"

const columnas = [
  { titulo: "Expresión oral", criterioId: 1, etiquetaValor: (n?: { valor?: number }) => (n ? `Nivel ${n.valor}` : "Sin valor") },
  { titulo: "Contenido", criterioId: 2, etiquetaValor: (n?: { valor?: number }) => (n ? `Nivel ${n.valor}` : "Sin valor") },
]

describe("describirCambioCriterio", () => {
  it("nombra el criterio que cambió con su valor anterior y el nuevo", () => {
    const antes = [{ criterioId: 1, valor: 30 }, { criterioId: 2, valor: 25 }]
    const despues = [{ criterioId: 1, valor: 30 }, { criterioId: 2, valor: 40 }]
    expect(describirCambioCriterio(columnas, antes, despues)).toEqual({
      criterio: "Contenido",
      anterior: "Nivel 25",
      nuevo: "Nivel 40",
    })
  })

  it("devuelve null si nada cambió", () => {
    const notas = [{ criterioId: 1, valor: 30 }]
    expect(describirCambioCriterio(columnas, notas, notas)).toBeNull()
  })
})

describe("detalleCapturado", () => {
  it("lista solo lo capturado", () => {
    expect(detalleCapturado(columnas, [{ criterioId: 2, valor: 40 }])).toBe("Contenido (Nivel 40)")
  })
})

describe("etiquetaEstadoResultado", () => {
  it("traduce el estado", () => {
    expect(etiquetaEstadoResultado("NO_PRESENTO")).toBe("No presentó")
    expect(etiquetaEstadoResultado("PENDIENTE")).toBe("Sin estado")
  })
})
