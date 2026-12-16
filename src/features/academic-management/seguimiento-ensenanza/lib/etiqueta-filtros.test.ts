import { describe, expect, it } from "vitest"

import { PANEL_VACIO, type OpcionesSeguimiento } from "@/features/academic-management/seguimiento-ensenanza/api/types"
import { etiquetaFiltros } from "@/features/academic-management/seguimiento-ensenanza/lib/etiqueta-filtros"

const op = (value: string, label: string) => ({ value, label, sede: "", jornada: "", inicio: "", fin: "" })
const opciones: OpcionesSeguimiento = {
  sedes: [op("1", "IE Central")],
  jornadas: [op("501", "Mañana")],
  grupos: [op("10", "6°A")],
  asignaturas: [op("7", "Inglés")],
  periodos: [op("70", "Período 1")],
}
const semana = { ...PANEL_VACIO, search: "", desde: "2026-12-14", hasta: "2026-12-20" }

describe("etiquetaFiltros", () => {
  it("sin filtros deja el rango de fechas", () => {
    expect(etiquetaFiltros(semana, opciones)).toBe("Fechas: 14/12/2026 – 20/12/2026")
  })

  it("nombra lo elegido y la búsqueda, sin ids", () => {
    const todo = { ...semana, sede: "1", jornada: "501", grupo: "10", asignatura: "7", periodo: "70", search: " Rosa " }
    expect(etiquetaFiltros(todo, opciones)).toBe(
      "Fechas: 14/12/2026 – 20/12/2026 · Sede: IE Central · Jornada: Mañana · Grado/Grupo: 6°A · Área: Inglés · Período: Período 1 · Búsqueda: Rosa",
    )
  })

  it("omite un valor que no está en las opciones", () => {
    expect(etiquetaFiltros({ ...semana, sede: "99" }, opciones)).toBe("Fechas: 14/12/2026 – 20/12/2026")
  })
})
