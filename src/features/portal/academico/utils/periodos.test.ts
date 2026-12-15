import { describe, expect, it } from "vitest"

import type { PeriodoPortal } from "@/features/portal/academico/api/types"
import { periodoInicial } from "@/features/portal/academico/utils/periodos"

const p = (id: number, actual = false): PeriodoPortal => ({ id, nombre: `P${id}`, desde: "", hasta: "", actual })

describe("periodoInicial", () => {
  const periodos = [p(1), p(2, true), p(3)]
  it("el de la URL", () => expect(periodoInicial(periodos, 3)).toBe(3))
  it("el actual si la URL no lo trae o no existe", () => {
    expect(periodoInicial(periodos, undefined)).toBe(2)
    expect(periodoInicial(periodos, 99)).toBe(2)
  })
  it("el último sin actual", () => expect(periodoInicial([p(1), p(2)], undefined)).toBe(2))
  it("sin períodos", () => expect(periodoInicial([], undefined)).toBeUndefined())
})
