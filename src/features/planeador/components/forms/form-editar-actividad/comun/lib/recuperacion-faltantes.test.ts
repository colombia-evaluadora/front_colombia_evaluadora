import { describe, expect, it } from "vitest"

import { erroresRecuperacion, recuperacionFaltantes } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/recuperacion-faltantes"

const base = {
  esRecuperacion: true,
  recuperacionDestino: "",
  recuperacionActividadId: undefined,
  recuperacionPeriodoNivelarId: undefined,
}

describe("erroresRecuperacion", () => {
  it("sin recuperación no exige nada", () => {
    expect(erroresRecuperacion({ ...base, esRecuperacion: false })).toEqual({})
  })

  it("recuperación vacía exige la modalidad", () => {
    expect(erroresRecuperacion(base)).toEqual({
      recuperacionDestino: "Indique qué desea recuperar (actividad o nota final).",
    })
  })

  it("Refuerzo exige la actividad original, con el rótulo", () => {
    const errores = erroresRecuperacion({ ...base, recuperacionDestino: "ACTIVIDAD" }, "experiencia")
    expect(errores.recuperacionActividadId).toBe("Seleccione qué experiencia se va a recuperar.")
  })

  it("Nivelación de período exige el período a nivelar", () => {
    expect(erroresRecuperacion({ ...base, recuperacionDestino: "PERIODO" }).recuperacionPeriodoNivelarId).toBe(
      "Seleccione el Período de Evaluación a nivelar.",
    )
    expect(erroresRecuperacion({ ...base, recuperacionDestino: "PERIODO", recuperacionPeriodoNivelarId: 3 })).toEqual({})
  })

  it("Habilitación no exige actividad ni período", () => {
    expect(erroresRecuperacion({ ...base, recuperacionDestino: "NOTA_FINAL" })).toEqual({})
  })
})

describe("recuperacionFaltantes", () => {
  it("lista los nombres visibles en el orden del form", () => {
    expect(recuperacionFaltantes({ ...base, recuperacionDestino: "ACTIVIDAD" })).toEqual([
      "Actividad sumativa original (actividad)",
    ])
  })
})
