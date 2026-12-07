import { describe, expect, it } from "vitest"

import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"
import { contenidoVisible } from "@/features/planeador/lib/calendario-contenido"

const HOY = "2027-03-11"
const actividades = [
  { id: 1, status: "programada" },
  { id: 2, status: "retrasada" },
] as ActividadCalendario[]
const clases = [
  { fecha: "2027-03-10", estado_sesion: "PENDIENTE" },
  { fecha: "2027-03-10", estado_sesion: "REGISTRADA" },
] as SesionCalendario[]
const base = { actividades, clases, hoy: HOY }

describe("contenido visible del calendario", () => {
  it("sin contador elegido muestra todo", () => {
    const r = contenidoVisible({ ...base, estado: undefined, soloAsistenciasPendientes: false })
    expect(r.actividades).toHaveLength(2)
    expect(r.clases).toHaveLength(2)
  })

  it("asistencias pendientes: solo clases pendientes y ninguna barra", () => {
    const r = contenidoVisible({ ...base, estado: undefined, soloAsistenciasPendientes: true })
    expect(r.actividades).toEqual([])
    expect(r.clases).toHaveLength(1)
  })

  it("un estado: solo las barras de ese estado y ninguna clase", () => {
    const r = contenidoVisible({ ...base, estado: "retrasada", soloAsistenciasPendientes: false })
    expect(r.actividades.map((a) => a.id)).toEqual([2])
    expect(r.clases).toEqual([])
  })
})
