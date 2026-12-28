export interface ObservacionPropuesta {
  texto: string
  origen: number
  /** Lo único que recibe la IA; trae las observaciones y evidencias contadas. */
  payload: { observaciones?: string[]; evidencias?: unknown[] } | null
  /** `false`: la IA no respondió y el texto son las observaciones registradas, sin redactar. */
  deIa: boolean
}

export type ResultadoLote = "GENERADA" | "OMITIDA"

export interface PropuestaLote {
  matriculaId: number
  asignaturaId: number | null
  resultado: ResultadoLote
  texto: string | null
  origen: number | null
  mensaje: string | null
  deIa: boolean
}

export interface FuenteObservacion {
  fecha: string | null
  actividad: string
  asignatura: string | null
  observacion: string | null
  estudiante: string | null
  estadoGuardado: string | null
  origenGuardado: number | null
}

export interface FilaObservacion {
  matriculaId: number
  asignaturaId: number | null
  observacion: string
  observacionIa?: string | null
  observacionesOrigen?: number | null
}
