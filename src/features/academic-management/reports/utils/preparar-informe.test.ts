import { describe, expect, it } from "vitest"

import { PERIODO_FINAL_ID, type FilaInforme } from "@/features/academic-management/reports/api/types"
import {
  etiquetaFiltrosInforme,
  lotesParaGuardar,
  prepararBoletin,
} from "@/features/academic-management/reports/utils/preparar-informe"

function fila(matriculaId: number, periodoId: number, parcial: Partial<FilaInforme> = {}): FilaInforme {
  return {
    matriculaId,
    periodoId,
    nombreCompleto: `Estudiante ${matriculaId}`,
    periodoNombre: `P${periodoId}`,
    periodoAbreviacion: null,
    modoPeriodo: "real",
    formato: "numerico",
    consolidado: false,
    observacionEstado: null,
    asignaturas: [{ estado: "proyectada", errorConfiguracion: false }],
    ...parcial,
  } as unknown as FilaInforme
}

describe("lotesParaGuardar", () => {
  const datos = [fila(1, 10), fila(1, 20), fila(2, 10, { asignaturas: [] })]

  it("agrupa por período las matrículas con notas por consolidar", () => {
    const lotes = lotesParaGuardar({
      datos,
      seleccion: new Set([1, 2]),
      marcas: new Set(),
      periodosReales: [10, 20],
      periodosCerrados: [],
    })
    expect(lotes).toEqual([
      { periodoId: 10, matriculas: [1] },
      { periodoId: 20, matriculas: [1] },
    ])
  })

  it("omite los períodos cerrados", () => {
    const lotes = lotesParaGuardar({
      datos,
      seleccion: new Set([1]),
      marcas: new Set(),
      periodosReales: [10, 20],
      periodosCerrados: [10],
    })
    expect(lotes.map((l) => l.periodoId)).toEqual([20])
  })
})

describe("prepararBoletin", () => {
  it("con un solo período real queda listo", () => {
    const resultado = prepararBoletin({ datos: [fila(1, 10)], seleccion: new Set([1]), marcas: new Set() })
    expect(resultado.listo).toBe(true)
    expect(resultado.estudiantes).toHaveLength(1)
    expect(resultado.estudiantes[0].sinConsolidar).toBe(true)
  })

  it("con varios períodos sin marcar explica qué falta", () => {
    const resultado = prepararBoletin({ datos: [fila(1, 10), fila(1, 20)], seleccion: new Set([1]), marcas: new Set() })
    expect(resultado.listo).toBe(false)
    expect(resultado.motivoNoListo).toContain("Estudiante 1")
  })
})

describe("etiquetaFiltrosInforme", () => {
  it("une grupo, períodos y búsqueda", () => {
    expect(
      etiquetaFiltrosInforme({
        grupoEtiqueta: "6A",
        periodos: [10, PERIODO_FINAL_ID],
        nombrePeriodo: () => "Período 1",
        busqueda: " ana ",
      }),
    ).toBe("Grupo: 6A   ·   Períodos: Período 1, Final   ·   Búsqueda: ana")
  })

  it("sin datos queda vacía", () => {
    expect(etiquetaFiltrosInforme({ grupoEtiqueta: undefined, periodos: [], nombrePeriodo: String, busqueda: "" })).toBe("")
  })
})
