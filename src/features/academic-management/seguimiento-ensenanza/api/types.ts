/** Un par grupo/asignatura de la carga académica (`carga` de `GET /seguimiento-ensenanza`). */
export interface CargaItem {
  fkTgrupo: number
  gradoGrupo: string
  fkTgrado: number
  fkTasignatura: number
  asignatura: string
  area: string | null
}

export interface CargaItemDto {
  fk_tgrupo: number
  grado_grupo: string
  fk_tgrado: number
  fk_tasignatura: number
  asignatura: string
  area: string | null
}

/** Fila de `GET /seguimiento-ensenanza` (SSO V843), tal como llega. */
export interface SeguimientoRowDto {
  fk_tfuncionario: number
  docente_nombre: string
  fk_tsede: number
  sede_nombre: string
  fk_tlv_jornada: number | null
  jornada_nombre: string | null
  grupos_texto: string | null
  carga: CargaItemDto[] | string | null
  programadas: number
  en_curso: number
  por_calificar: number
  retrasadas: number
  resultados_esperados: number
  resultados_registrados: number
  resultados_pct: number | null
  asistencias_pendientes: number
  total_count: number
  /** Rótulo oficial del Referente del grado de la carga; NULL si la carga abarca varios rótulos o no hay Referente. */
  rotulo_ejecucion: string | null
  rotulo_ejecucion_plural: string | null
}

export interface SeguimientoRow {
  /** Un Responsable de enseñanza puede repetirse por sede y jornada. */
  id: string
  fkTfuncionario: number
  docenteNombre: string
  fkTsede: number
  sedeNombre: string
  jornadaNombre: string
  gruposTexto: string
  areas: string[]
  programadas: number
  enCurso: number
  porCalificar: number
  retrasadas: number
  resultadosEsperados: number
  resultadosRegistrados: number
  resultadosPct: number | null
  asistenciasPendientes: number
  rotuloEjecucion: string | null
  rotuloEjecucionPlural: string | null
}

export interface SeguimientoLista {
  rows: SeguimientoRow[]
  totalCount: number
  pageCount: number
}

export type TipoOpcion = "SEDE" | "JORNADA" | "GRUPO" | "ASIGNATURA" | "PERIODO"

/** Fila de `GET /seguimiento-ensenanza/opciones`. */
export interface OpcionDto {
  tipo: TipoOpcion
  pk: number
  nombre: string
  fk_tsede: number | null
  sede_nombre: string | null
  fk_tlv_jornada: number | null
  /** Solo en las filas PERIODO. */
  fecha_inicio?: string | null
  fecha_fin?: string | null
}

export interface OpcionSeguimiento {
  value: string
  label: string
  /** Sede de la que depende (grupos y períodos). */
  sede: string
  /** Jornada del grupo. */
  jornada: string
  /** Fechas `yyyy-MM-dd` del período; vacías en las demás opciones. */
  inicio: string
  fin: string
}

export interface OpcionesSeguimiento {
  sedes: OpcionSeguimiento[]
  jornadas: OpcionSeguimiento[]
  grupos: OpcionSeguimiento[]
  asignaturas: OpcionSeguimiento[]
  periodos: OpcionSeguimiento[]
}

/** Filtros aplicados del tablero; vacío = sin filtrar. */
export interface SeguimientoFiltros {
  search: string
  sede: string
  jornada: string
  grupo: string
  asignatura: string
  periodo: string
  desde: string
  hasta: string
}

/** Lo que edita el panel de filtros (el texto libre vive en la barra). */
export type SeguimientoPanel = Omit<SeguimientoFiltros, "search">

export const PANEL_VACIO: SeguimientoPanel = {
  sede: "",
  jornada: "",
  grupo: "",
  asignatura: "",
  periodo: "",
  desde: "",
  hasta: "",
}

export interface SeguimientoParametrosDto {
  fk_testablecimiento: number
  dias_asistencia: number
  dias_evaluaciones: number
}

/** Fila de `GET /seguimiento-ensenanza/docentes/:ID/agenda`: la misma forma del calendario del Planeador. */
export interface AgendaActividadDto {
  fecha: string
  fecha_inicio: string
  fecha_cierre: string
  pk_tactividad: number
  titulo: string
  fk_tgrupo: number | null
  grupo: string | null
  fk_tasignatura: number | null
  asignatura: string | null
  area: string | null
  estado: string
  grado_grupo: string | null
  fk_treferente_curricular: number | null
  rotulo_ejecucion: string | null
  nivel: string | null
}

/** Fila de `.../agenda/clases`; un día inhábil llega sin hora ni estado. */
export interface AgendaClaseDto {
  fecha: string
  hora_inicio: string | null
  hora_fin: string | null
  bloque: number | null
  fk_tgrupo: number
  fk_tsede: number | null
  grupo: string
  grado_grupo: string | null
  fk_tasignatura: number
  asignatura: string
  area: string | null
  /** NULL en los grupos de asistencia Diaria: la clase no tiene sesión y no lleva badge. */
  estado_sesion: "REGISTRADA" | "PENDIENTE" | "SIN_ESTADO" | null
  dia_inhabil: boolean
  dia_inhabil_tipo?: string | null
  dia_inhabil_motivo?: string | null
}

/** Fila de `.../agenda/resumen`: los contadores y el período efectivo (el elegido o el vigente por omisión). */
export interface AgendaResumenDto {
  programadas: number
  en_curso: number
  por_calificar: number
  retrasadas: number
  asistencias_pendientes: number
  docente_nombre: string | null
  fk_tperiodo_evaluacion: number | null
  periodo_nombre: string | null
  periodo_inicio: string | null
  periodo_fin: string | null
}

export interface ParametrosEficiencia {
  establecimiento: number
  diasAsistencia: number
  diasEvaluaciones: number
}
