export type EstadoCuestionarioEstudiante = "POR_ABRIR" | "DISPONIBLE" | "CERRADO"
export type EstadoIntento = "EN_CURSO" | "FINALIZADO"

/** Último intento finalizado: el docente publica el resultado (W.19.CUE.3). */
export interface ResultadoIntento {
  numero: number
  finalizadoEn: string
  publicado: boolean
  porcentaje: number | null
  nota: number | null
  /** Nombre de la valoración; es lo que se muestra con formato cualitativo (Regla 99). */
  valoracion?: string | null
  comentarios: string | null
}

/** Inicio del cuestionario para el estudiante (W.19.CUE.1). */
export interface CuestionarioEstudiante {
  pkCuestionario: number
  actividad: string
  grupo: string | null
  asignatura: string | null
  titulo: string
  instrucciones: string
  apertura: string
  cierre: string
  duracionMin: number | null
  intentosPermitidos: number
  intentosUsados: number
  intentoEnCurso: number | null
  /** Intento con el que se ven las soluciones. */
  ultimoIntento: number | null
  estado: EstadoCuestionarioEstudiante
  resultado: ResultadoIntento | null
  /** Publicado, pendiente, rechazado o valorado por otro medio: ya no hay intentos nuevos. */
  oportunidadesCerradas?: boolean
  /** Cerraron las ventanas de todo el grupo, incluidas las adaptadas. */
  solucionesDisponibles: boolean
}

export interface OpcionIntento {
  pkOpcion: number
  texto: string
  /** Solo con las soluciones disponibles. */
  esCorrecta?: boolean
}

export interface PreguntaIntento {
  pkPregunta: number
  tipo: string
  enunciado: string
  puntajeMax: number
  opciones: OpcionIntento[]
  respuestaOpciones: number[] | null
  respuestaTexto: string | null
  archivos?: ArchivoRespuesta[]
}

export interface ArchivoRespuesta {
  pkTarchivo: number
  nombre: string
}

/** Intento del estudiante, sin claves y en el orden de su semilla (`fn_cuestionario_intento_estudiante_interno`). */
export interface IntentoEstudiante {
  pkIntento: number
  numero: number
  estado: EstadoIntento
  inicio: string
  cierreEfectivo: string
  /** Lo calcula el servidor: el reloj no se detiene si hay desconexión. */
  segundosRestantes: number | null
  titulo: string
  instrucciones: string
  preguntas: PreguntaIntento[]
  guardadoEn: string | null
}

export interface RespuestaIntento {
  pkPregunta: number
  opciones: number[]
  texto: string | null
  /** Solo en preguntas tipo Archivo: el conjunto completo. */
  archivos?: ArchivoRespuesta[]
}
