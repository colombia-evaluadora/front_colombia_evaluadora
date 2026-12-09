import { describe, expect, it } from "vitest"

import {
  toActividadCalendario,
  type ActividadCalendarioRow,
} from "@/features/planeador/api/query/use-actividades-calendario-query"
import { toActividadesStatsCounts } from "@/features/planeador/api/query/use-actividades-stats-query"

describe("stats del Planeador", () => {
  it("programadas sale de su columna y los alias de siempre alimentan los otros estados", () => {
    expect(
      toActividadesStatsCounts({
        programadas: 5,
        pending: 4,
        in_progress: 3,
        completed: 2,
        cancelled: 1,
        asistencias_pendientes: 7,
      }),
    ).toEqual({
      programada: 5,
      "por-calificar": 4,
      "en-curso": 3,
      completada: 2,
      retrasada: 1,
      asistenciasPendientes: 7,
    })
  })

  it("sin fila todo vale 0", () => {
    expect(toActividadesStatsCounts(undefined)).toMatchObject({ programada: 0, asistenciasPendientes: 0 })
  })
})

describe("calendario del Planeador", () => {
  const fila = {
    fecha: "2026-12-01T00:00:00.000Z",
    fecha_inicio: "2026-12-01T00:00:00.000Z",
    fecha_cierre: "2026-12-03T00:00:00.000Z",
    pk_tactividad: 9,
    titulo: "Taller",
    grupo: null,
    asignatura: null,
    area: null,
    estado: "VENCIDA",
    grado_grupo: "601",
  } as ActividadCalendarioRow

  it("mapea referente, rótulo y nivel", () => {
    const a = toActividadCalendario({
      ...fila,
      fk_treferente_curricular: 12,
      rotulo_ejecucion: "Proyecto",
      nivel: "Primaria",
    })
    expect(a).toMatchObject({
      id: 9,
      fechaInicio: "2026-12-01",
      status: "retrasada",
      referenteId: 12,
      rotulo: "Proyecto",
      nivel: "Primaria",
    })
  })

  it("sin esos campos quedan undefined", () => {
    const a = toActividadCalendario({ ...fila, fk_treferente_curricular: null })
    expect(a.referenteId).toBeUndefined()
    expect(a.rotulo).toBeUndefined()
    expect(a.nivel).toBeUndefined()
  })
})
