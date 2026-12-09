import { describe, expect, it } from "vitest"

import type { EscalaCriterio } from "@/features/planeador/api/types/actividad"
import { nuevoCriterio, numeroDesdeInput, tipoEscalaForzado, valorMaximoCriterio } from "./escala-criterios"

describe("escala-criterios", () => {
  it("convierte el input numérico", () => {
    expect(numeroDesdeInput("")).toBeUndefined()
    expect(numeroDesdeInput("7.5")).toBe(7.5)
  })

  it("el máximo cualitativo es el mayor puntaje", () => {
    const c = { niveles: [{ ponderacion: 2 }, { ponderacion: null }, { ponderacion: 5 }] } as unknown as EscalaCriterio
    expect(valorMaximoCriterio(c)).toBe(5)
    expect(valorMaximoCriterio({ niveles: [] } as unknown as EscalaCriterio)).toBeUndefined()
  })

  it("no inventa valores sin escala", () => {
    const c = nuevoCriterio("Numérica", { sinEscala: true, valorMinimo: 0, valorMaximo: 5 } as never)
    expect(c.valorMinimo).toBeUndefined()
    expect(c.valorMaximo).toBeUndefined()
  })

  it("fuerza el único modo permitido", () => {
    expect(tipoEscalaForzado("Numérica", false, true)).toBe("Cualitativa")
    expect(tipoEscalaForzado("Cualitativa", true, false)).toBe("Numérica")
    expect(tipoEscalaForzado("Numérica", true, true)).toBeNull()
    expect(tipoEscalaForzado("Numérica", false, false)).toBeNull()
  })
})
