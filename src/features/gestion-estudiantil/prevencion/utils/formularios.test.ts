import { describe, expect, it } from "vitest"

import { validarValoracion } from "@/features/gestion-estudiantil/prevencion/utils/formularios"

const base = { fecha: new Date(2026, 4, 10), nivel: "1", analisis: "Análisis suficiente.", alternativa: "Modelo flexible" }
const error = (fechaAlternativa: Date) => validarValoracion({ ...base, fechaAlternativa }, new Date(2026, 5, 1)).fechaAlternativa

describe("validarValoracion", () => {
  it("la fecha acordada de inicio no puede ser anterior a la valoración", () => {
    expect(error(new Date(2026, 4, 9))).toBeDefined()
    expect(error(new Date(2026, 4, 10))).toBeUndefined()
  })
})
