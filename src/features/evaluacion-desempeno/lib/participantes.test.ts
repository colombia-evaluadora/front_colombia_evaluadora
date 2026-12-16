import { describe, expect, it } from "vitest"

import {
  calcularParticipante,
  esElegible,
  mesesAcumulados,
  tipoEvaluadoDe,
  validarPeriodos,
} from "@/features/evaluacion-desempeno/lib/participantes"

describe("meses acumulados", () => {
  it("cuenta como en las pantallas del prototipo", () => {
    // Meses de 30 días (informe, Sección 3.2): 301 días → 10,0.
    expect(mesesAcumulados([{ inicio: "2026-02-03", fin: "2026-11-30", tipo: "DOCENTE" }])).toBe(10)
    expect(mesesAcumulados([{ inicio: "2026-02-01", fin: "2026-11-30", tipo: "DOCENTE" }])).toBe(10.1)
    expect(mesesAcumulados([{ inicio: "2026-04-16", fin: "2026-11-29", tipo: "DOCENTE" }])).toBe(7.6)
    expect(mesesAcumulados([{ inicio: "2026-03-02", fin: "2026-11-30", tipo: "DOCENTE_ORIENTADOR" }])).toBe(9.1)
    expect(mesesAcumulados([{ inicio: "2026-07-01", fin: "2026-11-29", tipo: "DOCENTE" }])).toBe(5.1)
  })

  it("suma los períodos sin contar dos veces los días que se cruzan e ignora los incompletos", () => {
    const dos = [
      { inicio: "2026-02-02", fin: "2026-03-31", tipo: "DOCENTE" as const },
      { inicio: "2026-05-04", fin: "2026-06-30", tipo: "DOCENTE" as const },
    ]
    expect(mesesAcumulados(dos)).toBe(3.9)
    expect(mesesAcumulados([...dos, { inicio: "2026-03-01", fin: "2026-03-15", tipo: "DOCENTE" }])).toBe(3.9)
    expect(mesesAcumulados([{ inicio: "2026-02-02", tipo: "DOCENTE" }])).toBe(0)
  })
})

describe("tipo de evaluado y elegibilidad", () => {
  it("encargo de Coordinador: tres meses o más, el cargo al evaluar; menos, el titular", () => {
    expect(
      tipoEvaluadoDe([
        { inicio: "2026-02-01", fin: "2026-05-31", tipo: "COORDINADOR" },
        { inicio: "2026-06-01", fin: "2026-11-30", tipo: "DOCENTE" },
      ]),
    ).toBe("DOCENTE")
    expect(
      tipoEvaluadoDe([
        { inicio: "2026-02-01", fin: "2026-09-30", tipo: "DOCENTE" },
        { inicio: "2026-10-01", fin: "2026-11-30", tipo: "COORDINADOR" },
      ]),
    ).toBe("DOCENTE")
    expect(
      tipoEvaluadoDe([
        { inicio: "2026-02-02", fin: "2026-05-29", tipo: "DOCENTE" },
        { inicio: "2026-06-01", fin: "2026-11-30", tipo: "COORDINADOR" },
      ]),
    ).toBe("COORDINADOR")
    expect(
      tipoEvaluadoDe([
        { inicio: "2026-02-01", fin: "2026-02-10", tipo: "COORDINADOR" },
        { inicio: "2026-03-01", fin: "2026-03-10", tipo: "DOCENTE" },
      ]),
    ).toBe("DOCENTE")
    expect(tipoEvaluadoDe([])).toBeNull()
  })

  it("solo es elegible en propiedad y en carrera con tres meses o más", () => {
    expect(esElegible(3, "PROPIEDAD_CARRERA")).toBe(true)
    expect(esElegible(2.9, "PROPIEDAD_CARRERA")).toBe(false)
    expect(esElegible(5, "PERIODO_PRUEBA")).toBe(false)
    expect(calcularParticipante([{ inicio: "2026-02-03", fin: "2026-11-30", tipo: "DOCENTE" }], "PROPIEDAD_CARRERA")).toEqual({
      tipoEvaluado: "DOCENTE",
      mesesAcumulados: 10,
      elegible: true,
    })
  })
})

describe("validación de los períodos", () => {
  it("exige fechas dentro del año, fin posterior al inicio y sin cruces", () => {
    const errores = validarPeriodos(
      [
        { inicio: "2025-12-01", fin: "2026-01-31", tipo: "DOCENTE" },
        { inicio: "2026-06-10", fin: "2026-06-01", tipo: "DOCENTE" },
        { inicio: "2026-03-01", fin: "2026-04-30", tipo: "DOCENTE" },
        { inicio: "2026-04-01", fin: "2026-05-31" },
      ],
      { desde: "2026-01-01", hasta: "2026-12-31" },
    )
    expect(errores[0].inicio).toBe("Debe estar entre el 01/01/2026 y el 31/12/2026.")
    expect(errores[1].fin).toBe("La fecha de fin no puede ser anterior a la de inicio.")
    expect(errores[2].inicio).toBe("Se cruza con el período 4.")
    expect(errores[3]).toEqual({ tipo: "El tipo de evaluado es obligatorio.", inicio: "Se cruza con el período 3." })
    expect(validarPeriodos([{ inicio: "2026-02-03", fin: "2026-11-30", tipo: "DOCENTE" }], { desde: "2026-01-01", hasta: "2026-12-31" })).toEqual([{}])
  })
})
