import { describe, expect, it } from "vitest"

import {
  RAZONES_VACIAS,
  razonesParaBackend,
  razonesParaModificar,
} from "@/features/gestion-estudiantil/reintegracion/utils/razones"

describe("razones para el backend", () => {
  it("al crear sin razones no envía nada", () => {
    expect(razonesParaBackend(RAZONES_VACIAS, [])).toEqual({})
  })
  it("al modificar, desmarcar todas envía la lista vacía", () => {
    expect(razonesParaModificar(RAZONES_VACIAS, [])).toEqual({ RAZONES: [], OTRA_RAZON: null, FK_CAUSA_PRINCIPAL: null })
  })
  it("al modificar con razones envía las marcadas y la causa", () => {
    expect(razonesParaModificar({ marcadas: [3, 4], otraRazon: "", causa: "4" }, [])).toEqual({
      RAZONES: [3, 4],
      OTRA_RAZON: null,
      FK_CAUSA_PRINCIPAL: 4,
    })
  })
})
