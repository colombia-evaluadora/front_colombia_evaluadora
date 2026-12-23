/** Encuesta anónima a acudientes o estudiantes (Evaluación del Desempeño, Sección 2.1, etapa 2). */
export interface EncuestaPortal {
  id: number
  /** «Encuesta a acudientes — Matemáticas · Juan Ramírez». */
  titulo: string
  cierra: string
  abierta: boolean
  /** El sistema solo guarda que ya respondió, no qué respondió. */
  yaRespondio: boolean
  afirmaciones: AfirmacionEncuesta[]
}

export interface AfirmacionEncuesta {
  id: number
  texto: string
}

export interface RespuestaEncuesta {
  encuestaId: number
  matriculaId: number
  /** Afirmación → PK de la lista Respuesta de la encuesta. */
  respuestas: Record<number, number>
  comentarios: string
}
