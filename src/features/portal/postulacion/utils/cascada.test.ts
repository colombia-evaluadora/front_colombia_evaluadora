import { describe, expect, it } from "vitest"

import type { OpcionesPostulacion } from "@/features/portal/postulacion/api/types"
import {
  elegirConvocatoria,
  elegirEspecialidad,
  seleccionInicial,
} from "@/features/portal/postulacion/utils/cascada"

const ficha = { descripcion: "", actividades: "" }
const opciones: OpcionesPostulacion = {
  especialidadPrincipalId: 11,
  convocatorias: [
    {
      id: 1,
      receptorId: 90,
      receptor: "ITC",
      cierre: "2027-02-15",
      limiteMatricula: "2027-03-05",
      especialidades: [
        { id: 11, nombre: "Contabilidad", ficha },
        { id: 12, nombre: "Sistemas", ficha },
      ],
      cupos: [
        { id: 101, label: "Sede Principal · Tarde · Contabilidad", especialidadId: 11, cupo: 20, disponibles: 5, enEspera: 0 },
        { id: 102, label: "Sede Norte · Tarde · Sistemas", especialidadId: 12, cupo: 20, disponibles: 5, enEspera: 0 },
        { id: 103, label: "Sede Sur · Tarde · Sistemas", especialidadId: 12, cupo: 20, disponibles: 0, enEspera: 2 },
      ],
    },
  ],
}

describe("cascada de la postulación", () => {
  it("con un solo establecimiento deja elegida la especialidad principal y su único cupo", () => {
    expect(seleccionInicial(opciones, null)).toEqual({
      convocatoriaId: "1",
      especialidadId: "11",
      cupoId: "101",
    })
  })

  it("al cambiar cupo abre en el cupo actual", () => {
    expect(seleccionInicial(opciones, 103)).toEqual({
      convocatoriaId: "1",
      especialidadId: "12",
      cupoId: "103",
    })
  })

  it("una especialidad con varios cupos deja el cupo sin elegir", () => {
    const s = elegirEspecialidad(opciones.convocatorias[0], seleccionInicial(opciones, null), "12")
    expect(s.cupoId).toBe("")
  })

  it("con varios establecimientos no elige ninguno y cambiarlo vacía lo siguiente", () => {
    const dos = { ...opciones, convocatorias: [opciones.convocatorias[0], { ...opciones.convocatorias[0], id: 2 }] }
    expect(seleccionInicial(dos, null).convocatoriaId).toBe("")
    expect(elegirConvocatoria("2")).toEqual({ convocatoriaId: "2", especialidadId: "", cupoId: "" })
  })
})
