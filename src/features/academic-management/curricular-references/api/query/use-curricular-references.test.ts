import { describe, expect, it } from "vitest"

import { toCurricularReferencesSorting } from "@/features/academic-management/curricular-references/api/query/use-curricular-references"

describe("orden del listado de referentes", () => {
  it.each([
    ["name", "nombre"],
    ["educationLevel", "nivel_educativo"],
    ["pedagogicalApproach", "enfoque"],
    ["evaluationType", "tipo_evaluacion"],
    ["active", "estado"],
  ])("traduce la columna %s a la clave %s del back", (id, clave) => {
    expect(toCurricularReferencesSorting([{ id, desc: true }])).toEqual({ ID: clave, DESC: true })
  })

  it("sin orden no manda criterio", () => {
    expect(toCurricularReferencesSorting([])).toEqual({ ID: null, DESC: null })
  })
})
