import { describe, expect, it } from "vitest"

import type { Adaptacion } from "@/features/planeador/api/types/actividad"
import {
  adaptacionParaPut,
  esActividadConCuestionario,
  sinCamposDelCuestionario,
} from "@/features/planeador/lib/adaptacion-cuestionario"

const fila = {
  tipo: "Tiempo",
  especificacionTipo: "",
  descripcion: "x",
  versionModificada: "archivo",
  versionModificadaRef: "",
  nombrePlantilla: "Guía",
  aplicaA: "A todo el grupo",
  estudiantesIds: [1],
  archivos: [{ nombre: "a.pdf", fkTarchivo: 3 }],
  cuestionario: { tipos: [] },
  cuestionarioDivergente: true,
} as unknown as Adaptacion

describe("adaptacionParaPut", () => {
  it("con cuestionario envía «No» sin plantilla y sin lo del cuestionario, sin mutar la fila", () => {
    const salida = adaptacionParaPut(fila, true)
    expect(salida).toMatchObject({ versionModificada: "no", nombrePlantilla: "", archivos: [] })
    expect(salida).not.toHaveProperty("cuestionario")
    expect(salida).not.toHaveProperty("cuestionarioDivergente")
    expect(fila.versionModificada).toBe("archivo")
    expect(fila.archivos).toHaveLength(1)
  })

  it("con otro instrumento conserva la versión y quita solo lo del cuestionario", () => {
    expect(adaptacionParaPut(fila, false)).toEqual(sinCamposDelCuestionario(fila))
    expect(adaptacionParaPut(fila, false).versionModificada).toBe("archivo")
  })
})

describe("esActividadConCuestionario", () => {
  it("exige evaluativa e instrumento Cuestionario en línea", () => {
    expect(esActividadConCuestionario({ esEvaluativa: true, instrumento: "Cuestionario en línea" })).toBe(true)
    expect(esActividadConCuestionario({ esEvaluativa: false, instrumento: "Cuestionario en línea" })).toBe(false)
    expect(esActividadConCuestionario({ esEvaluativa: true, instrumento: "Rúbrica" })).toBe(false)
  })
})
