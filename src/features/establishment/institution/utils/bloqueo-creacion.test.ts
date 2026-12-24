import { describe, expect, it } from "vitest"

import type { ConsultaCreacion } from "@/lib/cupo-licencia"
import { mensajeBloqueoCreacion, resaltadoBloqueoCreacion } from "@/features/establishment/institution/utils/bloqueo-creacion"

const negada = (motivo: ConsultaCreacion["motivo"], extra: Partial<ConsultaCreacion> = {}): ConsultaCreacion => ({
  permitida: false,
  motivo,
  cupoContratado: 30,
  cupoUtilizado: 30,
  fechaFin: "2026-11-16",
  ...extra,
})

describe("mensajeBloqueoCreacion", () => {
  it("no bloquea si la licencia lo permite", () => {
    expect(mensajeBloqueoCreacion({ ...negada(null), permitida: true }, false)).toBeNull()
  })

  it("cupo completo: el Supervisor lo pide al Superadministrador y este usa Solicitar ampliación", () => {
    expect(mensajeBloqueoCreacion(negada("CUPO_COMPLETO"), false)).toBe(
      "Alcanzó el cupo de establecimientos contratado (30 de 30). Para ampliarlo, solicítelo al Superadministrador.",
    )
    expect(mensajeBloqueoCreacion(negada("CUPO_COMPLETO"), true)).toBe(
      "Alcanzó el cupo de establecimientos contratado (30 de 30). Para ampliarlo, use Solicitar ampliación en Licencia.",
    )
  })

  it("licencia vencida con la fecha de fin", () => {
    expect(mensajeBloqueoCreacion(negada("VENCIDA"), false)).toMatch(/^La licencia venció el 16\/11\/2026\. /)
  })

  it("resalta la fecha de la licencia vencida y el cupo usado", () => {
    expect(resaltadoBloqueoCreacion(negada("VENCIDA"))).toBe("16/11/2026")
    expect(resaltadoBloqueoCreacion(negada("CUPO_COMPLETO"))).toBe("30 de 30")
    expect(resaltadoBloqueoCreacion(negada("SUSPENDIDA"))).toBeNull()
  })

  it("entorno de respaldo: producción para el territorial, migración para el Superadministrador", () => {
    expect(mensajeBloqueoCreacion(negada("RESPALDO"), false)).toMatch(/Use el entorno de producción\.$/)
    expect(mensajeBloqueoCreacion(negada("RESPALDO"), true)).toMatch(/solicite una migración al personal técnico\.$/)
  })

  it("suspendida, sin conexión y no válida no dependen del rol", () => {
    for (const motivo of ["SUSPENDIDA", "SIN_CONEXION", "NO_VALIDA"] as const) {
      expect(mensajeBloqueoCreacion(negada(motivo), true)).toBe(mensajeBloqueoCreacion(negada(motivo), false))
    }
  })
})
