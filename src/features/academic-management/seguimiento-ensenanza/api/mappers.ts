import type {
  CargaItem,
  CargaItemDto,
  OpcionDto,
  OpcionesSeguimiento,
  OpcionSeguimiento,
  ParametrosEficiencia,
  SeguimientoParametrosDto,
  SeguimientoRow,
  SeguimientoRowDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

/** El JSONB llega como arreglo o como texto según el motor. */
export function parseCarga(carga: SeguimientoRowDto["carga"]): CargaItem[] {
  if (carga == null) return []
  const items = typeof carga === "string" ? (JSON.parse(carga) as CargaItemDto[]) : carga
  return items.map((c) => ({
    fkTgrupo: c.fk_tgrupo,
    gradoGrupo: c.grado_grupo,
    fkTgrado: c.fk_tgrado,
    fkTasignatura: c.fk_tasignatura,
    asignatura: c.asignatura,
    area: c.area,
  }))
}

/** Áreas de la carga, sin repetir y en orden alfabético. */
export function areasDeCarga(carga: CargaItem[]): string[] {
  const areas = new Set<string>()
  for (const c of carga) if (c.area) areas.add(c.area)
  return [...areas].sort((a, b) => a.localeCompare(b, "es"))
}

export function mapSeguimientoRow(dto: SeguimientoRowDto): SeguimientoRow {
  return {
    id: `${dto.fk_tfuncionario}-${dto.fk_tsede}-${dto.fk_tlv_jornada ?? 0}`,
    fkTfuncionario: dto.fk_tfuncionario,
    docenteNombre: dto.docente_nombre,
    fkTsede: dto.fk_tsede,
    sedeNombre: dto.sede_nombre,
    jornadaNombre: dto.jornada_nombre ?? "",
    gruposTexto: dto.grupos_texto ?? "",
    areas: areasDeCarga(parseCarga(dto.carga)),
    programadas: Number(dto.programadas),
    enCurso: Number(dto.en_curso),
    porCalificar: Number(dto.por_calificar),
    retrasadas: Number(dto.retrasadas),
    resultadosEsperados: Number(dto.resultados_esperados),
    resultadosRegistrados: Number(dto.resultados_registrados),
    resultadosPct: dto.resultados_pct == null ? null : Number(dto.resultados_pct),
    asistenciasPendientes: Number(dto.asistencias_pendientes),
    rotuloEjecucion: dto.rotulo_ejecucion ?? null,
    rotuloEjecucionPlural: dto.rotulo_ejecucion_plural ?? null,
  }
}

const opcion = (dto: OpcionDto): OpcionSeguimiento => ({
  value: String(dto.pk),
  label: dto.nombre,
  sede: dto.fk_tsede == null ? "" : String(dto.fk_tsede),
  jornada: dto.fk_tlv_jornada == null ? "" : String(dto.fk_tlv_jornada),
  inicio: dto.fecha_inicio?.slice(0, 10) ?? "",
  fin: dto.fecha_fin?.slice(0, 10) ?? "",
})

export function mapOpciones(dtos: OpcionDto[]): OpcionesSeguimiento {
  const deTipo = (tipo: OpcionDto["tipo"]) => dtos.filter((d) => d.tipo === tipo).map(opcion)
  return {
    sedes: deTipo("SEDE"),
    jornadas: deTipo("JORNADA"),
    grupos: deTipo("GRUPO"),
    asignaturas: deTipo("ASIGNATURA"),
    periodos: deTipo("PERIODO"),
  }
}

export function mapParametros(dto: SeguimientoParametrosDto): ParametrosEficiencia {
  return {
    establecimiento: dto.fk_testablecimiento,
    diasAsistencia: Number(dto.dias_asistencia),
    diasEvaluaciones: Number(dto.dias_evaluaciones),
  }
}
