import { describe, expect, it } from "vitest"

import type { ActividadStatus } from "@/features/planeador/api/types/actividad"
import {
  estadoDerivadoToStatus,
  normalizarEstadoUrl,
  statusToEstadoDerivado,
} from "@/features/planeador/lib/estado-derivado"

const PARES: [string, ActividadStatus][] = [
  ["PROGRAMADA", "programada"],
  ["EN_EVALUACION", "en-curso"],
  ["PENDIENTE_POR_EVALUAR", "por-calificar"],
  ["VENCIDA", "retrasada"],
  ["FINALIZADA", "completada"],
]

describe("estado derivado de la Regla 93", () => {
  it.each(PARES)("%s <-> %s va y vuelve", (codigo, clave) => {
    expect(estadoDerivadoToStatus(codigo)).toBe(clave)
    expect(statusToEstadoDerivado(clave)).toBe(codigo)
  })

  it("SIN_PROGRAMAR y lo desconocido caen en programada", () => {
    expect(estadoDerivadoToStatus("SIN_PROGRAMAR")).toBe("programada")
    expect(estadoDerivadoToStatus("OTRO")).toBe("programada")
  })

  it("las claves nuevas de la URL se conservan", () => {
    for (const [, clave] of PARES) expect(normalizarEstadoUrl(clave)).toBe(clave)
  })

  it("las claves viejas de una URL guardada pasan a su equivalente", () => {
    expect(normalizarEstadoUrl("cancelled")).toBe("retrasada")
    expect(normalizarEstadoUrl("pending")).toBe("por-calificar")
    expect(normalizarEstadoUrl("in-progress")).toBe("en-curso")
    expect(normalizarEstadoUrl("completed")).toBe("completada")
  })

  it("vacío o desconocido se descarta", () => {
    expect(normalizarEstadoUrl(undefined)).toBeUndefined()
    expect(normalizarEstadoUrl("")).toBeUndefined()
    expect(normalizarEstadoUrl("xyz")).toBeUndefined()
  })
})
