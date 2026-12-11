import { describe, expect, it } from "vitest"
import { groupRatingScales, type RatingScaleRow } from "./use-rating-scales"
import { scaleForLevel } from "../types/rating-scales"

const row = (id: number, nivel: number, min: number, max: number): RatingScaleRow => ({
  id,
  nombre: "Superior",
  abreviacion: "S",
  tipo: "1",
  tipo_name: "Aprobatoria",
  iconografia: `icono-${nivel}`,
  teaching_level_id: nivel,
  nota_minima: min,
  nota_maxima: max,
  nota_equivalente: min,
  total_count: 2,
  escala_id: nivel * 100,
})

describe("valoraciones iguales en varios niveles", () => {
  it("cada nivel conserva su banda, sus notas y su ícono", () => {
    const [scale] = groupRatingScales([row(1, 10, 9, 10), row(2, 20, 8.5, 9.5)], new Map())
    expect(scaleForLevel(scale, 10)).toMatchObject({ codigo: 1, notaMinima: 9, notaMaxima: 10, iconografia: "icono-10" })
    expect(scaleForLevel(scale, 20)).toMatchObject({ codigo: 2, notaMinima: 8.5, notaMaxima: 9.5, iconografia: "icono-20" })
  })
})
