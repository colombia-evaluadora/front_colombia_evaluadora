import { describe, expect, it } from "vitest"

import type { Licencia } from "@/features/administration/licencia/api/types"
import { avisosLicencia, sinConexionProlongada } from "@/features/administration/licencia/lib/licencia"

const AHORA = new Date("2026-12-24T12:00:00Z")

const vigente: Licencia = {
  estado: "VIGENTE",
  cliente: "Secretaría de Educación de Prueba",
  modalidad: "INFRAESTRUCTURA_CLIENTE",
  fechaInicio: "2026-06-01",
  fechaFin: "2027-05-31",
  zonaHoraria: "hora de Colombia",
  cupoContratado: 30,
  cupoUtilizado: 27,
  cupoEnTramite: 0,
  ultimaComunicacion: "2026-12-24T11:00:00Z",
  conectado: true,
  version: 1,
  modulos: [],
}

const titulos = (l: Partial<Licencia>, puedeAmpliar = true) =>
  avisosLicencia({ ...vigente, ...l }, puedeAmpliar, AHORA).map((a) => a.titulo)

describe("sinConexionProlongada", () => {
  it("empieza al pasar 24 horas, no una hora después", () => {
    const sinConexion = (ultimaComunicacion: string | null) =>
      sinConexionProlongada({ ...vigente, conectado: false, ultimaComunicacion }, AHORA)
    expect(sinConexion("2026-12-23T12:00:00Z")).toBe(false)
    expect(sinConexion("2026-12-23T11:59:00Z")).toBe(true)
    expect(sinConexion(null)).toBe(false)
  })
})

describe("avisosLicencia", () => {
  it("no avisa con la licencia vigente, programada o pendiente de activación", () => {
    expect(titulos({})).toEqual([])
    expect(titulos({ estado: "PROGRAMADA" })).toEqual([])
    expect(titulos({ estado: "PENDIENTE_ACTIVACION", cupoContratado: 0, cupoUtilizado: 0, fechaFin: null })).toEqual([])
  })

  it("da qué pasa y su efecto en dos líneas", () => {
    const [aviso] = avisosLicencia(
      { ...vigente, conectado: false, ultimaComunicacion: "2026-12-22T12:00:00Z" },
      true,
      AHORA,
    )
    expect(aviso.titulo).toBe("No hay conexión con el servicio de licencias")
    expect(aviso.efecto).toBe("No se pueden crear establecimientos hasta que se restablezca.")
  })

  it("reúne una línea por situación", () => {
    expect(titulos({ estado: "VENCIDA", fechaFin: "2026-11-16", cupoUtilizado: 30 })).toEqual([
      "La licencia venció el 16/11/2026",
      "Alcanzó el cupo de establecimientos contratado (30 de 30)",
    ])
  })

  it("solo quien puede pedir la ampliación ve cómo hacerlo", () => {
    const texto = (puede: boolean) => avisosLicencia({ ...vigente, cupoUtilizado: 30 }, puede, AHORA)[0].texto
    expect(texto(true)).toBe(
      "Alcanzó el cupo de establecimientos contratado (30 de 30). Para ampliarlo, use Solicitar ampliación en Licencia.",
    )
    expect(texto(false)).toBe(
      "Alcanzó el cupo de establecimientos contratado (30 de 30). La ampliación la solicita el Administrador.",
    )
  })
})
