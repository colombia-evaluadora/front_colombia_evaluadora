import { describe, expect, it } from "vitest"

import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import {
  clasesPendientes,
  clasesPorDia,
  diasConClase,
  estadoDeClase,
  etiquetaGrupoClase,
  horaCorta,
  resumenDeDia,
} from "@/features/planeador/lib/calendario-clases"

const HOY = "2027-03-11"
const clase = (fecha: string, hora: string, estado: SesionCalendario["estado_sesion"], grupo = "6A") =>
  ({ fecha, hora_inicio: hora, estado_sesion: estado, grupo }) as SesionCalendario

describe("clases del calendario", () => {
  it("las futuras no llevan estado y las pendientes son de hoy hacia atrás", () => {
    expect(estadoDeClase(clase("2027-03-12", "07:00:00", "PENDIENTE"), HOY)).toBeNull()
    expect(estadoDeClase(clase("2027-03-11", "07:00:00", "PENDIENTE"), HOY)).toBe("pendiente")
    expect(estadoDeClase(clase("2027-03-08", "07:00:00", "REGISTRADA"), HOY)).toBe("registrada")
  })

  it("agrupa por día y ordena por hora", () => {
    const mapa = clasesPorDia([
      clase("2027-03-08", "09:00:00", "REGISTRADA"),
      clase("2027-03-09", "07:00:00", "REGISTRADA"),
      clase("2027-03-08", "07:00:00", "REGISTRADA"),
    ])
    expect([...mapa.keys()]).toEqual(["2027-03-08", "2027-03-09"])
    expect(mapa.get("2027-03-08")?.map((c) => c.hora_inicio)).toEqual(["07:00:00", "09:00:00"])
  })

  it("resume el día y filtra las pendientes", () => {
    const clases = [
      clase("2027-03-10", "07:00:00", "REGISTRADA"),
      clase("2027-03-10", "09:00:00", "PENDIENTE"),
      clase("2027-03-12", "09:00:00", "PENDIENTE"),
    ]
    expect(resumenDeDia(clases, HOY)).toEqual({ total: 3, pendientes: 1, registradas: 1 })
    expect(clasesPendientes(clases, HOY)).toHaveLength(1)
  })

  it("los días con clase excluyen los inhábiles", () => {
    const clases = [clase("2027-03-08", "07:00:00", "REGISTRADA"), clase("2027-03-09", "07:00:00", "REGISTRADA")]
    expect([...diasConClase(clases, new Map([["2027-03-09", {}]]))]).toEqual(["2027-03-08"])
  })

  it("pinta HH:mm desde el TIMESTAMP del backend o desde una hora suelta", () => {
    expect(horaCorta("2026-12-02T07:00:00.000Z")).toBe("07:00")
    expect(horaCorta("2027-03-11T07:00:00")).toBe("07:00")
    expect(horaCorta("2027-03-11 13:45:00")).toBe("13:45")
    expect(horaCorta("7:05:00")).toBe("07:05")
    expect(horaCorta(null)).toBe("")
  })

  it("sin cero a la izquierda solo cuando se pide («7:00»)", () => {
    expect(horaCorta("2026-12-02T07:00:00.000Z", true)).toBe("7:00")
    expect(horaCorta("2027-03-11 13:45:00", true)).toBe("13:45")
    expect(horaCorta(null, true)).toBe("")
  })

  it("el grupo de la clase es el rótulo del backend si llega y «grado-grupo» si no", () => {
    expect(etiquetaGrupoClase({ grado: "6", grupo: "A", grado_grupo: "6A" })).toBe("6A")
    expect(etiquetaGrupoClase({ grado: "6", grupo: "A" })).toBe("6-A")
  })
})
