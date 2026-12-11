import { describe, expect, it } from "vitest"

import type { Etapa } from "@/features/evaluacion-desempeno/api/types"
import { erroresPublicacion, ordenarEtapas, sumaPesos, validarEtapa } from "@/features/evaluacion-desempeno/lib/cronograma"

const etapa = (e: Partial<Etapa>): Etapa => ({ id: null, tipo: "SEGUIMIENTO", nombre: "Seguimiento I", inicio: "2026-06-01", fin: "2026-06-30", peso: null, ...e })

/** El cronograma 2026 · A del prototipo (D.5.CRO.1). */
const CRONOGRAMA: Etapa[] = [
  etapa({ tipo: "PLANEACION", nombre: null, inicio: "2026-02-03", fin: "2026-02-28" }),
  etapa({ nombre: "Seguimiento I", inicio: "2026-06-01", fin: "2026-06-30" }),
  etapa({ nombre: "Seguimiento II", inicio: "2026-09-01", fin: "2026-09-30" }),
  etapa({ tipo: "VALORACION_INTERMEDIA", nombre: "Valoración I", inicio: "2026-10-01", fin: "2026-10-15", peso: 40 }),
  etapa({ tipo: "VALORACION_FINAL", nombre: null, inicio: "2026-11-10", fin: "2026-11-30", peso: 60 }),
  etapa({ tipo: "NOTIFICACION_RECURSOS", nombre: null, inicio: "2026-11-25", fin: "2026-12-18" }),
]

describe("cronograma del ciclo (D.5.CRO)", () => {
  it("el cronograma del prototipo se puede publicar: pesos 40 + 60 y Notificación cruzada con la Valoración final", () => {
    expect(sumaPesos(CRONOGRAMA)).toBe(100)
    expect(erroresPublicacion(CRONOGRAMA)).toEqual([])
  })

  it("no publica si los pesos no suman 100, falta la final o dos etapas se traslapan", () => {
    const sinFinal = CRONOGRAMA.filter((e) => e.tipo !== "VALORACION_FINAL")
    expect(erroresPublicacion(sinFinal)).toContain("Falta la etapa Valoración final.")
    expect(erroresPublicacion(sinFinal).some((m) => m.includes("deben sumar 100"))).toBe(true)
    const cruzadas = [...CRONOGRAMA, etapa({ nombre: "Seguimiento III", inicio: "2026-09-20", fin: "2026-10-05" })]
    expect(erroresPublicacion(cruzadas).some((m) => m.includes("Seguimiento II y Seguimiento III se traslapan"))).toBe(true)
  })

  it("Seguimiento admite hasta 3 y las etapas únicas solo una", () => {
    const tres = [...CRONOGRAMA, etapa({ nombre: "Seguimiento III", inicio: "2026-10-16", fin: "2026-10-31" })]
    expect(validarEtapa(etapa({ nombre: "Seguimiento IV", inicio: "2026-01-05", fin: "2026-01-20" }), tres).tipo).toBe("Esta etapa admite hasta 3.")
    expect(validarEtapa(etapa({ tipo: "PLANEACION", nombre: null, inicio: "2026-01-05", fin: "2026-01-20" }), CRONOGRAMA).tipo).toBe(
      "Esta etapa ya está en el cronograma.",
    )
  })

  it("el nombre va de 3 a 60 caracteres y solo en Seguimiento y Valoración intermedia; el peso, solo en las valoraciones", () => {
    const otras = CRONOGRAMA.slice(0, 1)
    expect(validarEtapa(etapa({ nombre: "S1" }), otras).nombre).toBe("De 3 a 60 caracteres.")
    expect(validarEtapa(etapa({ nombre: "" }), otras).nombre).toBe("El nombre es obligatorio.")
    expect(validarEtapa(etapa({ tipo: "VALORACION_FINAL", nombre: null, peso: null }), otras).peso).toBe("El peso es obligatorio en las valoraciones.")
    expect(validarEtapa(etapa({ tipo: "PLANEACION", nombre: null, inicio: "2026-03-01", fin: "2026-03-10" }), []).nombre).toBeUndefined()
  })

  it("avisa el cruce de fechas y la fecha de fin anterior a la de inicio", () => {
    expect(validarEtapa(etapa({ nombre: "Seguimiento III", inicio: "2026-06-15", fin: "2026-07-15" }), CRONOGRAMA).inicio).toBe(
      "Las fechas se cruzan con Seguimiento I.",
    )
    expect(validarEtapa(etapa({ inicio: "2026-06-30", fin: "2026-06-01" }), []).fin).toBe("La fecha de fin no puede ser anterior a la de inicio.")
  })

  it("ordena por tipo de etapa y, dentro del tipo, por fecha", () => {
    const desordenadas = [CRONOGRAMA[4], CRONOGRAMA[2], CRONOGRAMA[0], CRONOGRAMA[1]]
    expect(ordenarEtapas(desordenadas).map((e) => e.nombre ?? e.tipo)).toEqual(["PLANEACION", "Seguimiento I", "Seguimiento II", "VALORACION_FINAL"])
  })
})
