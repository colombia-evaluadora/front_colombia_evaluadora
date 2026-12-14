import { describe, expect, it } from "vitest"

import type { AgendaClaseDto } from "@/features/academic-management/seguimiento-ensenanza/api/types"
import {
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
  grupo: "A",
  grado_grupo: "6A",
  fk_tasignatura: 9,
  asignatura: "Aritmética",
  area: "Matemáticas",
  estado_sesion: "PENDIENTE",
  dia_inhabil: false,
}

describe("agenda-adaptadores", () => {
  it("separa el grado del grupo y deja el día en yyyy-MM-dd", () => {
    expect(toSesionCalendario(clase)).toMatchObject({ fecha: "2026-12-07", grado: "6", grupo: "A", fk_asignatura: 9 })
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
    expect(
      toConteos({ programadas: 1, en_curso: 2, por_calificar: 3, retrasadas: 4, asistencias_pendientes: 5 }),
    ).toEqual({ programada: 1, "en-curso": 2, "por-calificar": 3, retrasada: 4, completada: 0, asistenciasPendientes: 5 })
    expect(toConteos(undefined)).toBeUndefined()
  })
})
