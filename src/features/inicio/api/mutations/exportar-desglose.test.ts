import { describe, expect, it } from "vitest"

import { cuerpoExportarDesglose, MAX_COLUMNAS_DESGLOSE, membreteDesglose } from "@/features/inicio/api/mutations/exportar-desglose"
import type { ColumnaTabla, OpcionesDesglose, ParametrosDesglose } from "@/features/inicio/api/types/inicio"

const params: ParametrosDesglose = {
  filtros: { SEDE_JORNADA: [2], GRADO: [] },
  agruparPor: "GRUPO",
  mostrar: "RESULTADO",
  page: 3,
  pageSize: 10,
}

const col = (id: string, rotulo: string): ColumnaTabla => ({ id, rotulo, tipo: "TEXTO" })

describe("cuerpoExportarDesglose", () => {
  it("manda los filtros de la pantalla sin paginación y las columnas en C01.. con sus rótulos", () => {
    const cuerpo = cuerpoExportarDesglose("GA_REGISTRO_ASISTENCIA", params, [col("grupo", "Grupo"), col("resultado", "Resultado")])
    expect(cuerpo).toEqual({
      filters: { CODIGO: "GA_REGISTRO_ASISTENCIA", FILTROS: params.filtros, AGRUPAR_POR: "GRUPO", MOSTRAR: "RESULTADO" },
      columns: ["c01", "c02"],
      columnLabels: { c01: "Grupo", c02: "Resultado" },
    })
  })

  it("no pasa de las columnas que declara el reporte", () => {
    const muchas = Array.from({ length: MAX_COLUMNAS_DESGLOSE + 3 }, (_, i) => col(`k${i}`, `Col ${i}`))
    const cuerpo = cuerpoExportarDesglose("X", params, muchas)
    expect(cuerpo.columns).toHaveLength(MAX_COLUMNAS_DESGLOSE)
    expect(cuerpo.columns.at(-1)).toBe("c12")
  })
})

describe("membreteDesglose", () => {
  const opciones: OpcionesDesglose = {
    titulo: "Registro de asistencia",
    corte: null,
    nivel: "ESTABLECIMIENTO",
    descripcion: null,
    filtros: [
      { id: "SEDE_JORNADA", rotulo: "Sede y Jornada", opciones: [{ id: 1, nombre: "Principal · Mañana" }, { id: 2, nombre: "Norte · Tarde" }] },
      { id: "GRADO", rotulo: "Grado", opciones: [{ id: 5, nombre: "Quinto" }] },
    ],
    agruparPor: ["SEDE_JORNADA", "GRUPO"],
    agruparInicial: "SEDE_JORNADA",
    buscar: false,
    ciclo: null,
    ciclos: null,
    mostrar: true,
  }

  it("nombra los filtros elegidos y la agrupación", () => {
    expect(membreteDesglose(opciones, params, () => "Grupo")).toBe("Sede y Jornada: Norte · Tarde · Agrupar por: Grupo")
  })

  it("dice cuando muestra los excluidos", () => {
    const p = { ...params, filtros: {}, mostrar: "EXCLUIDOS" as const }
    expect(membreteDesglose(opciones, p, () => "Grupo")).toBe("Agrupar por: Grupo · Mostrar: Excluidos")
  })
})
