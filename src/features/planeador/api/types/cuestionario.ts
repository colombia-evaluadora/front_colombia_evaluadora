/** `ESTADO` de `TCUESTIONARIO`. */
export type CuestionarioEstado = "BORRADOR" | "HABILITADO"

/** `estado_revision` del listado de revisión. */
export type CuestionarioEstadoRevision = "SIN_INTENTOS" | "PENDIENTE_REVISION" | "CALIFICADO"

/** `estado_publicacion` del listado de revisión. */
export type CuestionarioEstadoPublicacion = "SIN_PUBLICAR" | "PENDIENTE_APROBACION" | "PUBLICADO" | "RECHAZADO"

/** `ESTADO` de un intento tal como lo devuelve `fn_cuestionario_intento_estado`. */
export type CuestionarioEstadoIntento = "EN_CURSO" | "FINALIZADO"

export interface CuestionarioOpcion {
  pk?: number
  texto: string
  esCorrecta: boolean
}

export interface CuestionarioPregunta {
  pk?: number
  /** `VALOR` de `TIPO_PREGUNTA`. */
  tipo: string
  enunciado: string
  puntajeMax: number
  opciones: CuestionarioOpcion[]
}

export interface CuestionarioAdaptacionVersion {
  instrucciones: string | null
  preguntas: CuestionarioPregunta[]
}

export interface CuestionarioAdaptacion {
  pkTactividadEstudiante: number
  estudiante: string
  /** `VALOR` de `ADAPTACION_CUESTIONARIO`. */
  tipos: string[]
  tiempoAdicionalMin: number | null
  apertura: string | null
  cierre: string | null
  version: CuestionarioAdaptacionVersion | null
}

export interface CuestionarioConfig {
  pkCuestionario: number
  titulo: string
  instrucciones: string
  apertura: string
  cierre: string
  duracionMin: number | null
  intentosPermitidos: number
  /** `VALOR` de `ORDEN_CUESTIONARIO`. */
  orden: string
  /** `VALOR` de `RETROALIMENTACION_CUESTIONARIO`. */
  retroalimentacion: string
  estado: CuestionarioEstado
  habilitadoEn: string | null
  tieneIntentos: boolean
  intentosIniciados: number
  preguntas: CuestionarioPregunta[]
  adaptaciones: CuestionarioAdaptacion[]
}

/** `GET /planeador/actividades/:ID/cuestionario`: `config` es null cuando `existe` es false. */
export interface Cuestionario {
  existe: boolean
  config: CuestionarioConfig | null
  puedeGuardar: boolean
  puedeHabilitar: boolean
  puedeRetirar: boolean
}

export interface GuardarCuestionarioInput {
  actividadId: number
  titulo: string
  instrucciones: string
  apertura: string
  cierre: string
  duracionMin: number | null
  intentosPermitidos: number
  orden: string
  retroalimentacion: string
  preguntas: CuestionarioPregunta[]
}

export interface GuardarAdaptacionCuestionarioInput {
  actividadId: number
  pkTactividadEstudiante: number
  tipos: string[]
  tiempoAdicionalMin: number | null
  apertura: string | null
  cierre: string | null
  instrucciones: string | null
  preguntas: CuestionarioPregunta[]
}

export interface RevisionCuestionarioParams {
  actividadId: number
  buscar?: string
  estadoRevision?: CuestionarioEstadoRevision
  estadoPublicacion?: CuestionarioEstadoPublicacion
  /** 1-based, como el backend. */
  page: number
  size: number
}

export interface EvidenciaAlternativa {
  archivos: { pk: number; nombre: string; orden: number }[]
  enlace: string | null
}

export interface RevisionCuestionarioRow {
  pk_tactividad_estudiante: number
  estudiante: string
  intentos_usados: number
  intentos_permitidos: number
  estado_revision: CuestionarioEstadoRevision
  pk_intento_seleccionado: number | null
  porcentaje: number | null
  estado_publicacion: CuestionarioEstadoPublicacion
  es_alternativa: boolean
  puede_publicar: boolean
  puede_valorar_alternativa: boolean
  total_count: number
  intentos: RevisionIntentoRow[] | null
  numero_intento_seleccionado: number | null
  porcentaje_vigente: number | null
  nota_homologada: number | null
  valoracion: string | null
  /** Null si no es una valoración por medio alternativo. */
  evidencia?: EvidenciaAlternativa | null
}

export interface RevisionIntentoRow {
  pk: number
  numero: number
  estado: CuestionarioEstadoIntento
  estado_revision: CuestionarioEstadoRevision
  porcentaje: number | null
  inicio: string | null
  finalizado_en: string | null
}

export interface RevisionIntento {
  pk: number
  numero: number
  estado: CuestionarioEstadoIntento
  estadoRevision: CuestionarioEstadoRevision
  porcentaje: number | null
  inicio: string | null
  finalizadoEn: string | null
}

export interface RevisionCuestionario {
  pkTactividadEstudiante: number
  estudiante: string
  intentosUsados: number
  intentosPermitidos: number
  estadoRevision: CuestionarioEstadoRevision
  pkIntentoSeleccionado: number | null
  porcentaje: number | null
  estadoPublicacion: CuestionarioEstadoPublicacion
  esAlternativa: boolean
  puedePublicar: boolean
  puedeValorarAlternativa: boolean
  /** Ordenados por número. */
  intentos: RevisionIntento[]
  numeroIntentoSeleccionado: number | null
  /** Resultado oficial ya registrado: el que publicar reemplaza. */
  porcentajeVigente: number | null
  /** Null si el formato de calificación no es numérico. */
  notaHomologada: number | null
  valoracion: string | null
  evidencia: EvidenciaAlternativa | null
}

export interface RevisionCuestionarioResult {
  rows: RevisionCuestionario[]
  totalCount: number
}

export interface IntentoArchivo {
  pkTarchivo: number
  nombre: string
}

export interface IntentoOpcion {
  pkOpcion: number
  orden: number
  texto: string
  esCorrecta: boolean
}

export interface IntentoPregunta {
  pkPregunta: number
  orden: number
  tipo: string
  enunciado: string
  puntajeMax: number
  /** Las preguntas abiertas y de archivo se califican a mano. */
  esManual: boolean
  opciones: IntentoOpcion[]
  pkRespuesta: number | null
  respuestaOpciones: number[]
  respuestaTexto: string | null
  puntos: number | null
  comentario: string | null
  archivos: IntentoArchivo[]
}

export interface IntentoCuestionario {
  pkIntento: number
  pkCuestionario: number
  numero: number
  pkTactividadEstudiante: number
  estudiante: string
  estado: CuestionarioEstadoIntento
  estadoRevision: CuestionarioEstadoRevision
  motivoFin: string | null
  inicio: string | null
  finalizadoEn: string | null
  puntos: number | null
  puntosPosibles: number | null
  porcentaje: number | null
  preguntas: IntentoPregunta[]
}

export interface CalificacionPregunta {
  pregunta: number
  puntos: number
  comentario?: string
}

export interface CalificarIntentoInput {
  actividadId: number
  pkIntento: number
  calificaciones: CalificacionPregunta[]
}

export interface ResultadoCalificacion {
  pkIntento: number
  puntos: number
  puntosPosibles: number
  porcentaje: number | null
  estadoRevision: CuestionarioEstadoRevision
  respuestasSinCalificar: number
}

export interface PublicarCuestionarioInput {
  actividadId: number
  estudiantes: number[]
  motivo?: string
}

export interface ResultadoPublicacion {
  pkTactividadEstudiante: number
  porcentaje: number
  estado: "PUBLICADO" | "PENDIENTE_APROBACION"
  pkSolicitud: number | null
}

export interface ValoracionAlternativaInput {
  actividadId: number
  pkTactividadEstudiante: number
  porcentaje: number
  motivo: string
  /** Evidencia por subir (hasta 3): la mutación sube cada una y manda sus pk en `ARCHIVOS`. */
  archivos?: File[]
  enlace?: string
}

export interface CuestionarioBorradorOpcion {
  /** Id local para las claves de la lista; el back no lo recibe. */
  id: number
  texto: string
  esCorrecta: boolean
}

export interface CuestionarioBorradorPregunta {
  id: number
  tipo: string
  enunciado: string
  puntajeMax: number | undefined
  opciones: CuestionarioBorradorOpcion[]
}

/** Lo que edita el Bloque 5: fechas como `yyyy-MM-ddTHH:mm`, `orden` y `retroalimentacion` por `VALOR` ("" = el predeterminado). */
export interface CuestionarioBorrador {
  titulo: string
  instrucciones: string
  apertura: string
  cierre: string
  duracionMin: number | undefined
  intentosPermitidos: number | undefined
  orden: string
  retroalimentacion: string
  preguntas: CuestionarioBorradorPregunta[]
}

/** Adaptación del cuestionario de una adaptación del Bloque 6: `tipos` por `VALOR`, fechas `yyyy-MM-ddTHH:mm`. */
export interface AdaptacionCuestionarioBorrador {
  tipos: string[]
  tiempoAdicionalMin: number | undefined
  apertura: string
  cierre: string
  instrucciones: string
  preguntas: CuestionarioBorradorPregunta[]
}
