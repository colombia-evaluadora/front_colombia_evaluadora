import { describe, expect, it } from "vitest"

import {
  ACCION_APOYO_ACADEMICO,
  ACCION_REMISION,
  accionParaBackend,
  validarAccionAcomp,
  valoresAccionDesde,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-acompanamiento"

const valores = {
  ...valoresAccionDesde(null, "5"),
  tipo: "1",
  descripcion: "Flexibilizar las entregas del período.",
  instruccion: "Ampliar los plazos de entrega.",
}
const errores = (instruccion: string, guardada: string | null = null) =>
  validarAccionAcomp("EMBARAZO", { ...valores, instruccion }, ACCION_APOYO_ACADEMICO, undefined, guardada).instruccion

describe("instrucción pedagógica", () => {
  it("es opcional y va de 10 a 400 caracteres", () => {
    expect(errores("")).toBeUndefined()
    expect(errores("corta")).toBeDefined()
    expect(errores("x".repeat(401))).toBeDefined()
    expect(errores(valores.instruccion)).toBeUndefined()
  })
  it("no deja vaciar la ya guardada: el backend la conservaría", () => {
    expect(errores("", "Ampliar los plazos.")).toBeDefined()
  })
  it("solo viaja con Apoyo académico: con otro tipo el backend la rechaza", () => {
    expect(accionParaBackend(1, null, valores, ACCION_APOYO_ACADEMICO, []).INSTRUCCION_PEDAGOGICA).toBe(valores.instruccion)
    expect(accionParaBackend(1, null, valores, ACCION_REMISION, []).INSTRUCCION_PEDAGOGICA).toBeNull()
    expect(validarAccionAcomp("EMBARAZO", { ...valores, instruccion: "corta" }, "OTRA").instruccion).toBeUndefined()
  })
})
