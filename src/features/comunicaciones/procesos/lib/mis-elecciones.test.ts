import { describe, expect, it } from "vitest"

import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import { estadoVotacion, modalidadVotacion, participacionVotacion } from "./mis-elecciones"

const base: MiProceso = {
  eleccion: 1,
  proceso: 1,
  procesoNombre: "P",
  nombre: "E",
  etapa: "DECISION",
  condicion: "NORMAL",
  postulacionHasta: null,
  postulacion: null,
  postulacionEstado: null,
  subsanarHasta: null,
  propuestoPor: null,
  puedePostular: false,
  puedeProponer: false,
  enPadron: true,
  canal: 10,
  votacionCierre: null,
  puedeReclamar: false,
}

describe("estado de una votación para el elector", () => {
  it("abierta en decisión, normal y sin cierre efectivo", () => {
    expect(estadoVotacion(base)).toBe("ABIERTA")
  })

  it("suspendida gana sobre la etapa", () => {
    expect(estadoVotacion({ ...base, condicion: "SUSPENDIDA" })).toBe("SUSPENDIDA")
  })

  it("cerrada con cierre efectivo o fuera de decisión", () => {
    expect(estadoVotacion({ ...base, cerradaEn: "2026-11-12T20:00:00Z" })).toBe("CERRADA")
    expect(estadoVotacion({ ...base, etapa: "RESULTADOS" })).toBe("CERRADA")
  })

  it("la participación distingue voto recibido, no participó y aún no ha votado", () => {
    expect(participacionVotacion({ ...base, yaVoto: true })).toBe("Voto recibido")
    expect(participacionVotacion({ ...base, etapa: "CERRADA" })).toBe("No participó")
    expect(participacionVotacion(base)).toBe("Aún no ha votado")
  })

  it("las de comité son nominales", () => {
    expect(modalidadVotacion({ ...base, metodo: "VALORACION_COMITE" })).toBe("Votación nominal")
    expect(modalidadVotacion(base)).toBe("Votación secreta")
  })
})
