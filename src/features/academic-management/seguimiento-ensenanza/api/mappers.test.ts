import { describe, expect, it } from "vitest"

import {
  areasDeCarga,
  mapOpciones,
  mapParametros,
  mapSeguimientoRow,
  parseCarga,
} from "@/features/academic-management/seguimiento-ensenanza/api/mappers"
import type {
  OpcionDto,
  SeguimientoRowDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

const carga = [
  { fk_tgrupo: 1, grado_grupo: "10°A", fk_tgrado: 10, fk_tasignatura: 5, asignatura: "Física", area: "Ciencias naturales" },
  { fk_tgrupo: 2, grado_grupo: "11°A", fk_tgrado: 11, fk_tasignatura: 6, asignatura: "Química", area: "Ciencias naturales" },
  { fk_tgrupo: 2, grado_grupo: "11°A", fk_tasignatura: 7, fk_tgrado: 11, asignatura: "Ética", area: null },
]

const dto: SeguimientoRowDto = {
  fk_tfuncionario: 11,
  docente_nombre: "Rosa Gil Patiño",
  fk_tsede: 1,
  sede_nombre: "IE Central",
  fk_tlv_jornada: 501,
  jornada_nombre: "Mañana",
  grupos_texto: "10°A, 11°A",
  carga,
  programadas: 2,
  en_curso: 1,
  por_calificar: 0,
  retrasadas: 1,
  resultados_esperados: 50,
  resultados_registrados: 44,
  resultados_pct: 88,
  asistencias_pendientes: 0,
  total_count: 1,
  rotulo_ejecucion: "Experiencia",
  rotulo_ejecucion_plural: "Experiencias",
}

describe("parseCarga", () => {
  it("acepta el JSON como arreglo o como texto", () => {
    expect(parseCarga(carga)).toEqual(parseCarga(JSON.stringify(carga)))
    expect(parseCarga(carga)[0]).toMatchObject({ fkTgrupo: 1, gradoGrupo: "10°A", asignatura: "Física" })
  })

  it("sin carga devuelve vacío", () => {
    expect(parseCarga(null)).toEqual([])
  })
})

describe("areasDeCarga", () => {
  it("no repite ni incluye las nulas", () => {
    expect(areasDeCarga(parseCarga(carga))).toEqual(["Ciencias naturales"])
  })
})

describe("mapSeguimientoRow", () => {
  it("pasa snake_case a camelCase y arma un id por sede y jornada", () => {
    expect(mapSeguimientoRow(dto)).toMatchObject({
      id: "11-1-501",
      docenteNombre: "Rosa Gil Patiño",
      jornadaNombre: "Mañana",
      areas: ["Ciencias naturales"],
      retrasadas: 1,
      resultadosPct: 88,
      asistenciasPendientes: 0,
    })
  })

  it("conserva el rótulo oficial y lo deja en null si el backend no lo da", () => {
    expect(mapSeguimientoRow(dto)).toMatchObject({ rotuloEjecucion: "Experiencia", rotuloEjecucionPlural: "Experiencias" })
    const sin = mapSeguimientoRow({ ...dto, rotulo_ejecucion: null, rotulo_ejecucion_plural: null })
    expect([sin.rotuloEjecucion, sin.rotuloEjecucionPlural]).toEqual([null, null])
  })

  it("deja el porcentaje en null cuando el backend no lo calcula", () => {
    expect(mapSeguimientoRow({ ...dto, resultados_pct: null }).resultadosPct).toBeNull()
  })
})

describe("mapOpciones", () => {
  it("separa por tipo y conserva sede y jornada como texto", () => {
    const dtos: OpcionDto[] = [
      { tipo: "SEDE", pk: 1, nombre: "IE Central", fk_tsede: 1, sede_nombre: "IE Central", fk_tlv_jornada: null },
      { tipo: "GRUPO", pk: 9, nombre: "10°A", fk_tsede: 1, sede_nombre: "IE Central", fk_tlv_jornada: 501 },
    ]
    const o = mapOpciones(dtos)
    expect(o.sedes).toEqual([{ value: "1", label: "IE Central", sede: "1", jornada: "", inicio: "", fin: "" }])
    expect(o.grupos).toEqual([{ value: "9", label: "10°A", sede: "1", jornada: "501", inicio: "", fin: "" }])
    expect(o.periodos).toEqual([])
  })

  it("los períodos traen sus fechas como yyyy-MM-dd", () => {
    const dto: OpcionDto = {
      tipo: "PERIODO",
      pk: 70,
      nombre: "Período 1",
      fk_tsede: 1,
      sede_nombre: "IE Central",
      fk_tlv_jornada: null,
      fecha_inicio: "2026-01-20T00:00:00.000Z",
      fecha_fin: "2026-04-30T00:00:00.000Z",
    }
    expect(mapOpciones([dto]).periodos).toEqual([
      { value: "70", label: "Período 1", sede: "1", jornada: "", inicio: "2026-01-20", fin: "2026-04-30" },
    ])
  })
})

describe("mapParametros", () => {
  it("convierte a números", () => {
    expect(mapParametros({ fk_testablecimiento: 1, dias_asistencia: 3, dias_evaluaciones: 4 })).toEqual({
      establecimiento: 1,
      diasAsistencia: 3,
      diasEvaluaciones: 4,
    })
  })
})
