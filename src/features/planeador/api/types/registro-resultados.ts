/** `GET /planeador/actividades/:ID/registro-resumen` (fn_actividad_registro_resumen). */
export interface RegistroResumen {
  registrados: number
  total: number
  sinRegistro: number
  completada: boolean
  puedeMarcarCompletada: boolean
  periodoCalificable: boolean
  periodoNombre: string | null
  esRecuperacion: boolean
  /** Tope de la nota de recuperación, en porcentaje. */
  notaMaximaRecuperacion: number | null
  requiereAprobacion: boolean
  sinEnviar: number
  /** Estudiantes con resultado eliminable. */
  conResultado: number
  noCursando: number
  pendientesAprobacion: number
  /** La actividad tiene chat o foro: habilita «Ver participaciones». */
  tieneEspacio: boolean
}

/** Mensaje de chat o foro del estudiante (`GET .../estudiantes/:ID/participaciones`). */
export interface ParticipacionRow {
  pk_tmensaje: number
  origen: "CHAT" | "FORO"
  tema: string | null
  contenido: string | null
  oculto: boolean
  creado_en: string
}

export interface Participacion {
  id: number
  origen: "CHAT" | "FORO"
  tema: string | null
  contenido: string | null
  oculto: boolean
  creadoEn: string
}

export interface RegistroResumenRow {
  registrados: number | null
  total: number | null
  sin_registro: number | null
  completada: boolean | null
  puede_marcar_completada: boolean | null
  periodo_calificable: boolean | null
  periodo_nombre: string | null
  es_recuperacion: boolean | null
  nota_maxima_recuperacion: number | null
  requiere_aprobacion: boolean | null
  sin_enviar: number | null
  con_resultado: number | null
  no_cursando: number | null
  pendientes_aprobacion: number | null
  tiene_espacio: boolean | null
}

/** Una corrección en periodo No calificable no borra: abre solicitud (`pendienteAprobacion`). */
export interface EliminarResultadoResult {
  eliminado: boolean
  pendienteAprobacion: boolean
  pkSolicitud: number | null
}

export interface EliminarResultadosResult {
  eliminados: number
  solicitudes: number
  excluidosNoCursando: number
  excluidosPendientes: number
}

export interface CompletarActividadResult {
  completada: boolean
  fechaCalificado: string | null
}

export interface DuplicarObservacionResult {
  copiados: number
}

export interface EnviarAprobacionResult {
  enviadas: number
}
