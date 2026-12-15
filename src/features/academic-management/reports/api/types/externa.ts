export interface AdscripcionNota {
  matriculaId: number
  matriculaComplementariaId: number | null
  establecimientoId: number | null
  establecimiento: string | null
  titulo: string | null
  asignaturaId: number | null
  asignatura: string | null
  periodoId: number | null
  periodoNombre: string | null
  periodoComplementariaId: number | null
  estadoNota: string | null
  notaPorcentaje: number | null
  notaHomologada: number | null
  valoracionNombre: string | null
  resultadoFinal: string | null
}

export interface ValoracionExterna {
  id: number
  nombre: string
  abreviacion: string | null
  porcentajeMin: number | null
  porcentajeMax: number | null
}

export interface FilaPlanillaExterna {
  matriculaId: number
  estudiante: string
  documento: string | null
  asignaturaId: number
  asignatura: string
  abreviacion: string | null
  institucion: string | null
  esNumerico: boolean
  formatoValor: string | null
  notaMaxima: number | null
  /** 0 si el formato es numérico; `null` si no. */
  notaMinima: number | null
  decimales: number | null
  escalaId: number | null
  valoraciones: ValoracionExterna[]
  notaExternaId: number | null
  porcentaje: number | null
  nota: number | null
  escalaValoracionId: number | null
  valoracion: string | null
  archivoSoporteId: number | null
  soporte: string | null
  observacion: string | null
  registradaEn: string | null
}

export interface PlanillaExternaParams {
  grupoId: number
  periodoId: number
}

export interface HistorialNotaExterna {
  notaExternaId: number
  porcentaje: number | null
  nota: number | null
  valoracion: string | null
  institucion: string | null
  archivoSoporteId: number | null
  soporte: string | null
  observacion: string | null
  motivoCorreccion: string | null
  vigente: boolean
  registradaEn: string | null
  registradaPor: string | null
}

export interface HistorialExternaParams {
  matriculaId: number
  asignaturaId: number
  periodoId: number
}

export interface NotaExternaRegistro {
  matriculaId: number
  asignaturaId: number
  /** Numérico: la nota del formato; cualitativo: `null` y va `escalaValoracionId`. */
  nota: number | null
  escalaValoracionId: number | null
  archivoId: number
  observacion: string | null
}
