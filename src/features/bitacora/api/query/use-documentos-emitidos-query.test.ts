import { describe, expect, it } from "vitest"

import { toDocumentosFilters } from "./use-documentos-emitidos-query"

const VACIOS = { q: "", sede: "", jornada: "", tipo: "", estado: "", desde: "2026-11-16", hasta: "2026-12-16" }

describe("toDocumentosFilters", () => {
  it("manda solo el rango cuando no hay filtros: el alcance lo pone el back", () => {
    expect(JSON.parse(JSON.stringify(toDocumentosFilters({ filters: VACIOS, establecimiento: "" })))).toEqual({
      DESDE: "2026-11-16",
      HASTA: "2026-12-16",
    })
  })

  it("manda los ids como número y la búsqueda sin espacios", () => {
    const filters = { ...VACIOS, q: " K7QM ", sede: "10", jornada: "88", tipo: "Diploma", estado: "ANULADO" }
    expect(toDocumentosFilters({ filters, establecimiento: "1" })).toEqual({
      FK_ESTABLECIMIENTO: 1,
      FK_SEDE: 10,
      FK_JORNADA: 88,
      BUSQUEDA: "K7QM",
      TIPO: "Diploma",
      ESTADO: "ANULADO",
      DESDE: "2026-11-16",
      HASTA: "2026-12-16",
    })
  })
})
