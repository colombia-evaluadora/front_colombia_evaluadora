/** Una fila de `POST /informes/formativo`: estudiante × período × actividad. */
export interface FilaFormativa {
  matriculaId: number
  estudiante: string
  documento: string | null
  periodoId: number
  periodoNombre: string
  estadoPeriodo: string
  evidenciasPeriodo: number
  ultimaActualizacionPeriodo: string | null
  asignaturaId: number | null
  asignatura: string | null
  unidadId: number | null
  unidad: string | null
  actividadId: number | null
  actividad: string | null
  observacion: string | null
  momento: string | null
  momentoNombre: string | null
  evidencias: number
  archivos: number[]
  /** Evidencia por enlace: alternativa a los archivos. */
  enlace: string | null
  actualizadoEn: string | null
  estadoMatricula: string | null
  estadoObservacion: string | null
  estadoObservacionAsignatura: string | null
}

export interface RegistroFormativo {
  actividadId: number
  actividad: string
  unidad: string | null
  observacion: string | null
  momento: string | null
  momentoNombre: string | null
  evidencias: number
  archivos: number[]
  /** Evidencia por enlace: alternativa a los archivos. */
  enlace: string | null
  actualizadoEn: string | null
}

export interface AreaFormativa {
  asignaturaId: number | null
  nombre: string
  estadoObservacion: string
  registros: RegistroFormativo[]
}

export interface EstudianteFormativo {
  matriculaId: number
  nombre: string
  documento: string | null
  periodoId: number
  periodoNombre: string
  estadoPeriodo: string
  evidencias: number
  ultimaActualizacion: string | null
  estadoMatricula: string | null
  estadoObservacion: string
  areas: AreaFormativa[]
}

export interface FormativoParams {
  grupoId: number
  periodos: number[]
  search?: string
}

/** Lo que la tabla pide a `generar`/`generar-lote`/`guardar`: un estudiante × área (`null` = transversal). */
export interface ObjetivoObservacion {
  matriculaId: number
  asignaturaId: number | null
  estudiante: string
  area: string
  /** Las actividades del área en el período, para dar el nivel (momento) de cada fuente. */
  registros: RegistroFormativo[]
}
