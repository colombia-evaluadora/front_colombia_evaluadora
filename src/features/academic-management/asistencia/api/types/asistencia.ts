/** Estado de la clase que devuelve el backend (fn_asistencia_estado_clase). */
export type EstadoClaseBackend = "REGISTRADA" | "PENDIENTE" | "SIN_ESTADO"

/** Estado con el que se pinta la clase (Sección 10.4): Registrada, Pendiente o, si es futura, sin estado.
 *  Pasar el plazo del aviso no crea otro estado: solo dispara el aviso (Regla 109.3). */
export type EstadoSesion = "REGISTRADA" | "PENDIENTE" | "SIN_ESTADO"


export type TipoAsistencia = 1 | 2 | 3 | 5 | 6

export interface SesionCalendario {
  fecha: string
  bloque: number | null
  fk_grupo: number
  grupo: string
  grado: string
  grado_nombre: string
  /** Rótulo completo del grupo («6A») cuando quien arma la sesión lo trae ya armado (la agenda del seguimiento). */
  grado_grupo?: string
  /** Sede de la clase, si quien la arma la conoce; la planilla de asistencia la exige. */
  fk_tsede?: number
  jornada: string
  jornada_nombre: string
  fk_asignatura: number
  asignatura: string
  es_formativa: boolean
  fk_tactividad: number | null
  actividad: string | null
  hora_inicio: string | null
  hora_fin: string | null
  estado_sesion: EstadoSesion
  total_estudiantes: number
  a_tiempo: number
  tarde: number
  ausentes: number
  horas: number
}

export interface AsistenciaCalendarioParams {
  SEDE: number
  ANIO: number
  MES: number
  GRUPO?: number
  ASIGNATURA?: number
  /** "Mis clases": el backend resuelve el docente desde el token y acota por
   *  `TDOCENTE_ASIGNATURA`. Sin esto, lo único que filtra es el alcance del
   *  rol -- para un docente, toda su sede. */
  MIAS?: boolean
}

export interface ResumenHoras {
  horas_semana: number
  horas_mes: number
  horas_anio: number
  horas_efectivas_mes: number
  registradas_mes: number
  /** Clases de hoy o antes sin registrar, incluidas las vencidas. */
  pendientes_mes: number
  vencidas_mes: number
}

export interface AsistenciaResumenHorasParams {
  SEDE: number
  FECHA: string
  GRUPO?: number
  ASIGNATURA?: number
  /** Ver `AsistenciaCalendarioParams.MIAS`. */
  MIAS?: boolean
}

export interface AsistenciaRegistroManual {
  fkMatricula: number
  tipoAsistencia: TipoAsistencia
  observacion?: string
  fkArchivo?: number | File
  /** Regla 109: justificación sin archivo que viaja con el registro; `null` la quita. */
  justificacion?: string | null
  fkFuenteJustificacion?: number | null
}

/** Justificación sin archivo hecha en la planilla antes de guardar. */
export interface JustificacionLocal {
  justificacion: string | null
  fuente: number | null
  fuenteNombre: string | null
}

/** Padrón de una sesión: `ASIGNATURA` (+ `BLOQUE` opcional) para un grupo normal, o `ACTIVIDAD` para uno formativo -- nunca ambos. */
export interface AsistenciaSesionEstudiantesParams {
  GRUPO: number
  ASIGNATURA?: number
  ACTIVIDAD?: number
  FECHA: string
  BLOQUE?: number | null
}

export interface RosterEstudiante {
  fk_tmatricula: number
  fk_testudiante: number
  estudiante: string
  documento: string
  pk_tasistencia: number | null
  tipo_asistencia_valor: TipoAsistencia | null
  tipo_asistencia: string | null
  observacion: string | null
  fk_soporte_archivo: number | null
  soporte_nombre: string | null
  hora_inicio: string | null
  hora_fin: string | null
  fk_tperiodo_evaluacion: number | null
  /** Regla 75: `false` = período No calificable (V141). */
  periodo_calificable?: boolean
  /** Regla 75: solicitud pendiente sobre este registro (V141). */
  pk_tsolicitud_aprobacion?: number | null
  cambio_tipo_asistencia_valor?: TipoAsistencia | null
  /** Versión del registro (`fn_asistencia_version`, sso V137) para el CAS de la escritura offline. */
  version_registro?: string | null
  /** Regla 109: justificación sin archivo (sso V139 y V542.7). */
  justificacion?: string | null
  fk_tlv_fuente_justificacion?: number | null
  fuente_justificacion?: string | null
  /** Regla 36 (Gestión Estudiantil): sanción de suspensión en firme ese día; queda No asistió (sso V141). */
  sancion?: string | null
  sancion_desde?: string | null
  sancion_hasta?: string | null
  /** Proceso disciplinario de la sanción. */
  proceso?: string | null
  /** Quien ya no estaba Cursando ese día: la fila se ve sin poder marcarse. */
  solo_lectura?: boolean | null
  /** Regla 109: el back dice si quien consulta puede justificar sin archivo. */
  puede_justificar?: boolean | null
  periodo_nombre?: string | null
  total_estudiantes: number
  registrados: number
}

/** `PATCH /asistencias/:ID`: con elementos, el cambio quedó pendiente (Regla 75). */
export interface AsistenciaEditarResponse {
  pk_tasistencia: number
  solicitudes_pendientes: number[]
  /** Sección 7: PKs de las actividades que la corrección dejó en No asistido (Regla 75). */
  actividades_no_asistido?: number[]
}

/** JSON de `valor_anterior` / `valor_propuesto` (fn_asistencia_correccion_solicitar_interno, V496.19). */
export interface ValorSolicitudAsistencia {
  /** El anterior llega como texto (VALOR del catálogo); el propuesto, `null` si no cambia. */
  tipoAsistencia: string | number | null
  observacion: string | null
  soporteArchivo: number | null
  /** Solo en `valor_anterior`: la sesión. */
  fecha?: string
  bloque?: number | null
  /** Solo en `valor_propuesto`: captura tardía, el registro todavía no existe. */
  alta?: boolean
  limpiarArchivo?: boolean
  limpiarObservacion?: boolean
  /** Solo en solicitudes de la planilla diaria (TASISTENCIA_DIARIA, sso V747). */
  bloqueLlegada?: number | null
  justificacion?: { texto: string | null; fkFuente: number | null }
}

/** Fila de `GET /aprobaciones/pendientes?tipo=CORRECCION_ASISTENCIA`: una por registro. */
export interface SolicitudAprobacionAsistencia {
  pk_tsolicitud_aprobacion: number
  tipo: string
  estado: string
  tabla_objeto: string
  fk_objeto: number
  fk_tgrupo: number
  grupo: string
  fk_tasignatura: number | null
  asignatura: string | null
  fk_tperiodo_evaluacion: number | null
  periodo_evaluacion: string | null
  fk_tactividad: number | null
  actividad: string | null
  estudiante: string
  valor_anterior: ValorSolicitudAsistencia
  valor_propuesto: ValorSolicitudAsistencia
  solicitante: string | null
  fecha_solicitud: string
  motivo: string | null
  /** La sesión de la solicitud (null en las de notas). */
  fk_tmatricula: number | null
  fecha: string | null
  bloque: number | null
}

/**
 * `ASIGNATURA` (+ `BLOQUE`, sesión por horario) o `ACTIVIDAD` (sesión
 * formativa, sin `BLOQUE`) -- exactamente una de las dos; la función rechaza
 * con 409 si faltan ambas (`CK_TASISTENCIA_CONTEXTO`).
 */
export interface AsistenciaRegistrarRequest {
  GRUPO: number
  ASIGNATURA?: number
  ACTIVIDAD?: number
  FECHA: string
  BLOQUE?: number | null
  REGISTROS?: AsistenciaRegistroManual[]
  MARCAR_TODOS?: TipoAsistencia
  /** Regla 77: obligatorio si el período ya no es calificable (va a aprobación). */
  MOTIVO?: string
}

export interface AsistenciaEditarRequest {
  TIPO_ASISTENCIA?: TipoAsistencia
  OBSERVACION?: string
  SOPORTE_ARCHIVO?: number
  LIMPIAR_ARCHIVO?: boolean
  LIMPIAR_OBSERVACION?: boolean
  /** Regla 77: obligatorio si la corrección va a aprobación. */
  MOTIVO?: string
}

export interface AsistenciaQueryFilters {
  FECHA_DESDE?: string | null
  FECHA_HASTA?: string | null
  /** Acota al alcance de la sede elegida; el permiso por rol lo resuelve el backend aparte. */
  SEDE?: number | null
  GRUPO?: number | null
  ASIGNATURA?: number | null
  /** Formativo (preescolar): filtra por actividad -- `ASIGNATURA` no encuentra estas filas (`FK_TASIGNATURA` queda `NULL`). */
  ACTIVIDAD?: number | null
  TIPO_ASISTENCIA?: TipoAsistencia | null
  SEARCH?: string | null
  /** NOMBRE de la jornada, tal como lo devuelve el calendario -- no el pk ni el VALOR. */
  JORNADA?: string | null
  /** NOMBRE del grado, tal como lo devuelve el calendario. */
  GRADO?: string | null
}

export interface AsistenciaQueryRequest {
  FILTERS: AsistenciaQueryFilters
  SORTING: { ID: string | null; DESC: boolean | null }
  PAGEINDEX: number
  PAGESIZE: number
}

export interface AsistenciaQueryRow {
  /** Primer registro de la corrida -- clave de fila; para editar se usan `pks`. */
  pk_tasistencia: number
  /** Todos los registros que colapsaron en esta fila (bloques consecutivos de la misma asignatura). */
  pks: number[]
  registros: number
  bloques: number[]
  /** Bloques que llevan el estado de la fila -- todos si la corrida entera lo comparte. */
  bloques_estado: number[]
  hora_inicio_estado: string | null
  hora_fin_estado: string | null
  estudiante: string
  documento: string
  grupo: string
  /** NOMBRE de TGRADO ("Segundo"); `grado_valor` es el CODIGO ("2"), que es lo que se pinta. */
  grado: string
  grado_valor: string
  /** NOMBRE de la jornada del grupo ("Mañana"); null si el grupo no tiene jornada. */
  jornada: string | null
  asignatura: string
  fecha: string
  bloque: number | null
  hora_inicio: string | null
  hora_fin: string | null
  tipo_asistencia_valor: TipoAsistencia
  tipo_asistencia: string
  observacion: string | null
  tiene_soporte: boolean
  fk_soporte_archivo: number | null
  soporte_nombre: string | null
  // Las 4 cuentan estudiantes distintos del set filtrado completo, no de la página,
  // y no suman entre sí: un estudiante puede asistir a una sesión y faltar a otra.
  total_estudiantes: number
  asistieron: number
  ausentes: number
  tarde: number
  total_count: number
  /** Sesiones del set filtrado (sso V438): con un estudiante buscado, sus totales del rango. */
  fallas?: number
  justificadas?: number
  retrasos?: number
  porcentaje_asistencia?: number | null
  /** Formativo (preescolar): la fila es de una actividad, no de `asignatura` (que llega `""`/dueña, no la sesión). */
  es_formativa: boolean
  fk_tactividad: number | null
  actividad: string | null
  /** Regla 75, pedido al backend (hoy no viene): la fila tiene una solicitud pendiente. */
  cambio_pendiente?: boolean
}


export interface SeguimientoFiltersValues {
  fechaDesde: string
  fechaHasta: string
  jornada: string
  grado: string
  grupo: string
  asignatura: string
  tipoAsistencia: string
}
