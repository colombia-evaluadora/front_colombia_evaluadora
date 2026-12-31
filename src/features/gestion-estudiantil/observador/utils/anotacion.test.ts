import { describe, expect, it } from "vitest"

import type { AnotacionRow, CodigoAnotacion } from "@/features/gestion-estudiantil/observador/api/types"
import { conCodigoActual, faltanParaMediacion } from "@/features/gestion-estudiantil/observador/utils/anotacion"

describe("faltanParaMediacion", () => {
  it("exige dos estudiantes solo al crear", () => {
    expect(faltanParaMediacion(true, 1, false)).toBe(true)
    expect(faltanParaMediacion(true, 2, false)).toBe(false)
    expect(faltanParaMediacion(true, 1, true)).toBe(false)
  })
})

describe("conCodigoActual", () => {
  const activo = { id: 1, codigo: "A1" } as CodigoAnotacion
  const anotacion = { fk_tcomportamiento: 2, codigo: "B2", descripcion: "Inactivo" } as AnotacionRow

  it("agrega el código de la anotación si ya no está habilitado", () => {
    expect(conCodigoActual([activo], anotacion).map((c) => c.codigo)).toEqual(["A1", "B2"])
  })
  it("no lo duplica ni agrega nada al crear", () => {
    expect(conCodigoActual([activo], { ...anotacion, fk_tcomportamiento: 1 })).toEqual([activo])
    expect(conCodigoActual([activo], undefined)).toEqual([activo])
  })
})
