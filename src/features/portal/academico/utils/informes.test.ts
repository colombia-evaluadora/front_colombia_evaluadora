import { describe, expect, it } from "vitest"

import type { InformePortal } from "@/features/portal/academico/api/types"
import { argumentosInforme, ayudaNoDisponible, periodoInforme } from "@/features/portal/academico/utils/informes"

const periodo: InformePortal = {
  tipo: "PERIODO",
  periodoId: 11,
  nombre: "Período 1",
  desde: "2027-01-18",
  hasta: "2027-04-02",
  disponible: true,
  reporte: "boletin",
  nivel: "SECUNDARIA",
}
const final: InformePortal = { ...periodo, tipo: "FINAL", periodoId: null, nombre: "Año 2027", reporte: "informes-final-documento", nivel: null }

describe("informes", () => {
  it("rotula el período y el año", () => {
    expect(periodoInforme(periodo)).toBe("Período 1 · 18/01 al 02/04/2027")
    expect(periodoInforme(final)).toBe("Año 2027")
  })
  it("ayuda de los no disponibles", () => {
    expect(ayudaNoDisponible(periodo, false)).toBe("Cuando se guarden las definitivas.")
    expect(ayudaNoDisponible(periodo, true)).toBe("Cuando se definan las observaciones del período.")
    expect(ayudaNoDisponible(final, false)).toBe("Al cierre del año escolar.")
  })
  it("argumentos del reporte", () => {
    expect(argumentosInforme(periodo, { grupoId: 5 }, 7001)).toEqual({
      key: "boletin",
      params: { nivel: "SECUNDARIA" },
      filters: { FK_TGRUPO: 5, FK_TPERIODO_EVALUACION: 11, FK_TMATRICULAS: [7001] },
    })
    expect(argumentosInforme(final, { grupoId: 5 }, 7001).params).toBeUndefined()
  })
})
