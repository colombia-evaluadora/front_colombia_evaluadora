import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"

import { selectCategoryQueryKey } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { railDelDia } from "@/features/planeador/lib/rail-guardado"
import { calendarioLocal, filtrarActividades, nombreInstrumento, statsLocales } from "@/features/planeador/lib/planeador-sin-red"

const act = (id: number, nombre: string, fechaInicio: string, fechaCierre: string, extra: Partial<Actividad> = {}) =>
  ({ id, nombre, fechaInicio, fechaCierre, status: "programada", estadoDerivado: "PROGRAMADA", instrumento: "Rúbrica", unidad: { id: 0, nombre: "" }, ...extra }) as Actividad

const todas = [
  act(1, "Crónica de viaje", "2026-11-03", "2026-11-06", { estadoDerivado: "PENDIENTE_POR_EVALUAR" }),
  act(2, "Cuento corto", "2026-11-05", "2026-11-05", { instrumento: "Lista de cotejo", status: "completada", estadoDerivado: "FINALIZADA" }),
  act(3, "Ensayo", "2026-10-20", "2026-10-25", { unidad: { id: 1, nombre: "Creación literaria" } }),
]

describe("Planeador sin conexión: filtrado local sobre lo descargado", () => {
  it("la búsqueda ignora mayúsculas y tildes y mira título, unidad e instrumento (como el ILIKE del backend)", () => {
    expect(filtrarActividades(todas, { search: "cr" }).map((a) => a.id)).toEqual([1, 3])
    expect(filtrarActividades(todas, { search: "COTEJO" }).map((a) => a.id)).toEqual([2])
  })

  it("filtra por estado derivado e instrumento", () => {
    expect(filtrarActividades(todas, { estados: "FINALIZADA,VENCIDA" }).map((a) => a.id)).toEqual([2])
    expect(filtrarActividades(todas, { instrumentoNombre: "rubrica" }).map((a) => a.id)).toEqual([1, 3])
  })

  it("el rail de cualquier día sale filtrado (búsqueda + día jueves 05)", () => {
    const r = railDelDia(filtrarActividades(todas, { search: "cr" }), "2026-11-05")
    expect(r.rows.map((a) => a.id)).toEqual([1])
    expect(r.diaAnterior).toBe("2026-11-04")
  })

  it("calendario de cualquier mes y resumen", () => {
    expect(calendarioLocal(todas, "2026-10-01", "2026-10-31").map((c) => [c.id, c.fecha])).toEqual([[3, "2026-10-20"]])
    expect(calendarioLocal(todas, "2026-11-01", "2026-11-30")).toHaveLength(2)
    expect(statsLocales(todas)).toEqual({
      programada: 2,
      "en-curso": 0,
      "por-calificar": 0,
      retrasada: 0,
      completada: 1,
      asistenciasPendientes: null,
    })
  })

  it("el instrumento del filtro se traduce por el catálogo guardado; sin catálogo no es derivable", () => {
    const qc = new QueryClient()
    expect(nombreInstrumento(qc, undefined)).toBeNull()
    expect(nombreInstrumento(qc, 9)).toBeUndefined()
    qc.setQueryData(selectCategoryQueryKey("INSTRUMENTO_EVALUACION"), [{ pk_lista_valor: 9, nombre: "Rúbrica" }])
    expect(nombreInstrumento(qc, 9)).toBe("Rúbrica")
  })
})
