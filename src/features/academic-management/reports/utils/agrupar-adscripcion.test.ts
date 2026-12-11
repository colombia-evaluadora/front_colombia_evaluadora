import { describe, expect, it } from "vitest"

import type { AdscripcionNota } from "@/features/academic-management/reports/api/types/externa"
import { agruparAdscripcionPorMatricula } from "@/features/academic-management/reports/utils/agrupar-adscripcion"

const nota = (matriculaId: number, asignaturaId: number) => ({ matriculaId, asignaturaId }) as AdscripcionNota

describe("agruparAdscripcionPorMatricula", () => {
  it("agrupa las filas del grupo por matrícula conservando el orden", () => {
    const resultado = agruparAdscripcionPorMatricula([nota(1, 10), nota(2, 10), nota(1, 11)])
    expect([...resultado.keys()]).toEqual([1, 2])
    expect(resultado.get(1)?.map((n) => n.asignaturaId)).toEqual([10, 11])
    expect(resultado.get(2)).toHaveLength(1)
  })

  it("sin filas devuelve un mapa vacío", () => {
    expect(agruparAdscripcionPorMatricula([]).size).toBe(0)
  })
})
