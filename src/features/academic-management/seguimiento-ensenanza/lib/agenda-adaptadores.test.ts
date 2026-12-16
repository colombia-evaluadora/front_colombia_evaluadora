import { describe, expect, it } from "vitest"

import type {
  AgendaClaseDto,
  AgendaResumenDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"
import {
  acotarRangoAgenda,
  areasDeAgenda,
  clasesDeAgenda,
  diasInhabilesDeAgenda,
  filtrarAgenda,
  toConteos,
  toSesionCalendario,
} from "@/features/academic-management/seguimiento-ensenanza/lib/agenda-adaptadores"

const clase: AgendaClaseDto = {
  fecha: "2026-12-07T00:00:00.000Z",
  hora_inicio: "2026-12-07T07:00:00.000Z",
  hora_fin: "2026-12-07T08:00:00.000Z",
  bloque: 1,
  fk_tgrupo: 5,
  fk_tsede: 3,
  grupo: "A",
  grado_grupo: "6A",
  fk_tasignatura: 9,
  asignatura: "Aritmética",
  area: "Matemáticas",
  estado_sesion: "PENDIENTE",
  dia_inhabil: false,
}

const resumen: AgendaResumenDto = {
  programadas: 1,
  en_curso: 2,
  por_calificar: 3,
  retrasadas: 4,
  asistencias_pendientes: 5,
  docente_nombre: "Rosa Pérez",
  fk_tperiodo_evaluacion: 70,
  periodo_nombre: "Período 1",
  periodo_inicio: "2026-12-01",
  periodo_fin: "2026-12-20",
}

describe("agenda-adaptadores", () => {
  it("separa el grado del grupo y deja el día en yyyy-MM-dd", () => {
    expect(toSesionCalendario(clase)).toMatchObject({ fecha: "2026-12-07", grado: "6", grupo: "A", fk_asignatura: 9 })
  })

  it("lleva el rótulo del grupo y la sede de la clase tal como los manda el backend", () => {
    expect(toSesionCalendario(clase)).toMatchObject({ grado_grupo: "6A", fk_tsede: 3 })
    expect(toSesionCalendario({ ...clase, fk_tsede: null }).fk_tsede).toBeUndefined()
  })

  it("una clase sin estado cae en SIN_ESTADO", () => {
    expect(toSesionCalendario({ ...clase, estado_sesion: null }).estado_sesion).toBe("SIN_ESTADO")
  })

  it("los días inhábiles no son clases y salen una sola vez", () => {
    const inhabil = { ...clase, hora_inicio: null, estado_sesion: null, dia_inhabil: true }
    const rows = [clase, inhabil, inhabil]
    expect(clasesDeAgenda(rows)).toHaveLength(1)
    expect(diasInhabilesDeAgenda(rows).map((d) => d.fecha)).toEqual(["2026-12-07"])
  })

  it("rotula el día inhábil con el tipo y el motivo del backend, o «Suspensión» si no llega", () => {
    const festivo = {
      ...clase,
      dia_inhabil: true,
      dia_inhabil_tipo: "FESTIVO",
      dia_inhabil_motivo: "San José",
    }
    const sinTipo = { ...clase, fecha: "2026-12-08T00:00:00.000Z", dia_inhabil: true }
    expect(diasInhabilesDeAgenda([festivo, sinTipo])).toEqual([
      { fecha: "2026-12-07", jornada: null, tipo: "FESTIVO", motivo: "San José" },
      { fecha: "2026-12-08", jornada: null, tipo: "SUSPENSION", motivo: null },
    ])
  })

  it("nunca pide más de 62 días: recorta el final de la vista Mes más larga y deja intacto un rango corto", () => {
    expect(acotarRangoAgenda("2026-11-30", "2026-12-11")).toEqual({ desde: "2026-11-30", hasta: "2026-12-11" })
    // Seis semanas de lunes a domingo: 42 días.
    expect(acotarRangoAgenda("2026-11-30", "2027-01-10")).toEqual({ desde: "2026-11-30", hasta: "2027-01-10" })
    expect(acotarRangoAgenda("2026-01-01", "2026-12-31")).toEqual({ desde: "2026-01-01", hasta: "2026-03-03" })
  })

  it("filtra por grupo y por área, y sin filtros devuelve lo mismo", () => {
    const otra = { ...clase, fk_tgrupo: 6, fk_tasignatura: 10, asignatura: "Geometría" }
    const rows = [clase, otra]
    expect(filtrarAgenda(rows, {})).toBe(rows)
    expect(filtrarAgenda(rows, { grupoId: 6 })).toEqual([otra])
    expect(filtrarAgenda(rows, { asignaturaId: 9 })).toEqual([clase])
    expect(filtrarAgenda(rows, { grupoId: 5, asignaturaId: 10 })).toEqual([])
  })

  it("lista las áreas de la agenda sin repetir y en orden", () => {
    const otra = { ...clase, fk_tasignatura: 10, asignatura: "Geometría" }
    expect(areasDeAgenda([clase, clase, otra])).toEqual([
      { id: 9, nombre: "Aritmética" },
      { id: 10, nombre: "Geometría" },
    ])
  })

  it("traduce el resumen a los estados del Planeador", () => {
    expect(toConteos(resumen)).toEqual({
      programada: 1,
      "en-curso": 2,
      "por-calificar": 3,
      retrasada: 4,
      completada: 0,
      asistenciasPendientes: 5,
    })
    expect(toConteos(undefined)).toBeUndefined()
  })
})
