/** Tipos de los endpoints `POST /api/eval-col/informes/...`. */

/** Centinela (no PK) de la fila Final dentro de `PERIODOS`; `[-1]` pide solo el Final. */
export const PERIODO_FINAL_ID = -1

/** `final` = nota del año calculada al vuelo, con `periodoId: PERIODO_FINAL_ID`. */
export type ModoPeriodo = "real" | "requerido" | "final"

/** Sin criterio de evaluación llega `cualitativo` (lo normal en preescolar). */
export type FormatoPeriodo = "numerico" | "cualitativo"

export type EstadoNota =
  | "sin_nota"
  /** Hay proyección y nunca se consolidó — gris. */
  | "proyectada"
  /** Consolidada y la proyección coincide — negro. */
  | "guardada"
  /** Consolidada pero la proyección difiere — negro + gris. */
  | "cambio_propuesto"
  /** Lo que le falta sacar (solo en `modo_periodo: "requerido"`). */
  | "requerido"
  /** Promedio del año calculado al vuelo (solo en `modo_periodo: "final"`). */
  | "final"

/** Estado de un período para un grupo (`fn_informe_estado_periodo_grupo`). */
export type EstadoPeriodo = "CON_DEFINITIVAS" | "SIN_DEFINITIVAS" | "NO_CALIFICADO"

/** P = proyectada (período sin definitivas); M = «menor calificación posible» (Regla 79). */
/** P proyectada, M mínima para aprobar, MC menor calificación posible. */
export type MarcaNota = "P" | "M" | "MC"

/** `BORRADOR` = generada por IA sin revisar; no sale en el boletín hasta guardarla. */
export type ObservacionEstado = "APROBADA" | "MODIFICADA" | "BORRADOR"

/** Sede + año + jornada resuelven el periodo académico. */
export interface SedeInforme {
  id: number
  nombre: string
  establecimientoId: number
  establecimientoNombre: string
}

export interface AnioInforme {
  anio: number
  esActual: boolean
}

/** Una fila por período académico: la terna puede resolver más de uno. */
export interface JornadaInforme {
  id: number
  nombre: string
  periodoAcademicoId: number
  periodoAcademicoNombre: string
  fechaInicio: string
  fechaFin: string
  enCurso: boolean
  /** Regla 80: quien consulta solo ve los grupos que dirige en esta jornada. */
  soloSusGrupos: boolean
  dirigeGrupo: boolean
  /** `false`: no tiene grupos asignados en la sede y jornada, sin informes que mostrar. */
  puedeVerInformes: boolean
}

export interface GrupoPeriodo {
  grupoId: number
  grupoCodigo: string | null
  grupoNombre: string
  /** Convención del planeador: los códigos negativos de preescolar son válidos. */
  grupoEtiqueta: string
  capacidad: number | null
  estudiantes: number
  /** La del grupo (no la del período académico); solo informativa. */
  jornadaId: number | null
  jornadaNombre: string | null
  gradoId: number
  gradoCodigo: string | null
  gradoNombre: string
  nivelEnsenanzaId: number | null
  nivelEnsenanzaNombre: string | null
  directorId: number | null
  directorNombre: string | null
  periodoAcademicoId: number
  /** Si puede escribir las observaciones del grupo, sin mirar el menú
   *  (`fn_informe_puede_observar`): el director de grupo, solo en referente Formativo. */
  puedeObservar: boolean
  /** Enfoque Formativo del referente del grado (Regla 30): informes narrativos, sin notas. */
  esFormativo: boolean
}

export interface PeriodoInforme {
  id: number
  nombre: string
  abreviacion: string | null
  fechaInicio: string
  fechaFin: string
  /** Viene del backend; no recalcular por fechas. */
  termino: boolean
  enCurso: boolean
  calificable: boolean
  /** Cerrado = no se consolida ni se editan observaciones. Ausente = abierto. */
  cerrado: boolean
  sede: string | null
  jornada: string | null
}

export interface AsignaturaInforme {
  asignaturaId: number
  nombre: string
  abreviacion: string
  area: string | null
  orden: number
  estado: EstadoNota
  esNumerico: boolean
  nota: number | null
  /** `null` con `cambio_propuesto` = se propone quitar la nota. */
  notaPropuesta: number | null
  valoracion: string | null
  simbolo: string | null
  aprobada: boolean | null
  marca: MarcaNota | null
  /** Regla 101: por qué quedó «Sin calificar» en un período ya guardado. */
  causaSinCalificar?: "ESTUDIANTE" | "ESTABLECIMIENTO" | null
  /** `pk` de la nota homologada por cambio de grupo; `null` si la nota no es homologada. */
  notaHomologadaId: number | null
  /** La nota homologada se corrigió después de su primera versión. */
  corregida: boolean
  /** Regla 102: «Externa — [institución]» cuando la nota vigente es externa; `null` si no. */
  externa: string | null
  /** Regla 70 (fila Final): área promovida con áreas pendientes. `nota` sigue siendo la final original. */
  nivelacion?: { estado: "PENDIENTE" | "NIVELADA"; nota: number | null; valoracion: string | null; simbolo: string | null } | null
  /** Recuperación (Regla 68): `nota` es la resultante y estas tres la original. */
  conRecuperacion: boolean
  notaOriginal: number | null
  valoracionOriginal: string | null
  simboloOriginal: string | null
  /** Modo requerido: ya le alcanza sin sacar nada más. */
  yaAsegurado: boolean
  /** Modo requerido: `false` = ya perdió (el valor llega aunque supere el máximo). */
  alcanzable: boolean
  /** Por qué no se puede calcular (sin criterio, sin escala…); con valor no se consolida. */
  errorConfiguracion: string | null
}

export interface FilaInforme {
  matriculaId: number
  nombreCompleto: string
  documento: string
  periodoId: number
  periodoNombre: string
  periodoAbreviacion: string | null
  /** Con `formato` decide cómo renderizar; en preescolar `asignaturas` no viene vacío. */
  modoPeriodo: ModoPeriodo
  formato: FormatoPeriodo
  esCualitativo: boolean
  consolidado: boolean
  promedioGuardado: number | null
  promedioProyectado: number | null
  puesto: number | null
  aprobadas: number
  reprobadas: number
  asignaturas: AsignaturaInforme[]
  observacion: string | null
  observacionEstado: ObservacionEstado | null
  observacionDesactualizada: boolean
  tieneCambiosPropuestos: boolean
  /** Imágenes adjuntas; en la fila Final, las de todo el año. */
  evidencias: number
  /** Del período de la fila; en la fila Final, `null`. */
  estadoPeriodo: EstadoPeriodo | null
  /** Habilita «Guardar definitivas»; lo decide el backend, no se recalcula. */
  puedeGuardarDefinitivas: boolean
  /** Solo si el estudiante no está Cursando (p. ej. Retirado); Cursando llega `null`. */
  estadoMatricula: string | null
}

/** Una imagen adjunta a la observación de una actividad (preescolar). */
export interface EvidenciaInforme {
  id: number
  archivoId: number
  nombre: string | null
  peso: number | null
  etiqueta: string | null
  fecha: string | null
  periodoId: number
  periodoNombre: string
  actividadId: number
  actividadTitulo: string | null
  observacion: string | null
  esFavorito: boolean
}

export interface HistorialDetalle {
  matriculaId: number
  estudiante: string
  documento: string | null
  /** Guardadas + actualizadas; el historial no conserva el desglose. */
  asignaturas: number
  /** Porcentaje 0-100 de ese día. No se pinta: no se puede homologar (V474). */
  promedio: number | null
}

export interface HistorialCambio {
  id: number
  grupoId: number
  grupoNombre: string
  /** `null` = informe completo; con valor, una asignatura desde la planilla. */
  asignaturaId: number | null
  asignaturaNombre: string | null
  /** `informe` = guardado completo; el otro origen es la planilla. */
  origen: string | null
  periodoId: number
  periodoNombre: string
  periodoAbreviacion: string | null
  usuario: string | null
  fecha: string
  momento: string
  /** Por estudiante: guardar un curso de 30 son 30 cambios. */
  estudiantes: number
  detalle: HistorialDetalle[]
}

export type EstadoCeldaPlanilla = "CALIFICADA" | "PENDIENTE" | "NO_ASIGNADA" | "NO_CALIFICABLE"

export interface CeldaPlanilla {
  orden: number
  actividadId: number
  titulo: string
  actividadEstudianteId: number | null
  estado: EstadoCeldaPlanilla
  porcentaje: number | null
  nota: number | null
  valoracion: string | null
  observacion: string | null
  /** Regla 55: `nota` es la propuesta pendiente; la vigente, `notaAnterior`. */
  solicitudPendiente: boolean
  notaAnterior: number | null
  /** Corrección de observación pendiente: el texto propuesto; el vigente, `observacion`. */
  observacionPropuesta: string | null
  /** Refuerzo aplicado (Reglas 70/71): la nota original de la actividad y la
   *  del refuerzo vigente, homologadas; `nota` sigue siendo la que computa. */
  notaOriginal: number | null
  notaRefuerzo: number | null
  esEvaluativa: boolean
  ponderacion: number | null
  notaMaxima: number | null
  instrumento: string | null
  fechaInicio: string | null
  fechaCierre: string | null
  /** Secuencia de Actividades (unidad temática) que agrupa la columna. */
  unidad: string | null
  estadoResultado: string | null
  estadoResultadoNombre: string | null
}

export interface FilaPlanilla {
  matriculaId: number
  estudianteId: number
  nombreCompleto: string
  /** Homologadas: la flecha compara lo que se dibuja, no los porcentajes. */
  definitivaGuardada: number | null
  definitivaProyectada: number | null
  /** Menor nota de una valoración Aprobatoria (la da el back); sin ella no hay flecha. */
  notaMinimaAprobatoria: number | null
  /** Rótulos del referente ya resueltos por el back; vienen en cada fila. */
  rotuloUnidad: string | null
  rotuloActividad: string | null
  actividades: CeldaPlanilla[]
}

export type ResultadoGuardado = "guardada" | "sin_proyeccion" | "error_configuracion"

export interface DetalleAsignaturaGuardada {
  asignatura: string
  resultado: ResultadoGuardado
  /** Solo con `error_configuracion`. */
  mensaje: string | null
  nota: number | null
}

/** Resultado de guardar las definitivas: por estudiante, qué pasó con cada asignatura. */
export interface ConsolidacionEstudiante {
  matriculaId: number
  estudiante: string
  /** Asignaturas cuya definitiva se escribió. */
  guardadas: number
  /** Asignaturas que no se escribieron (sin proyección o con error de configuración). */
  sinProyeccion: number
  promedio: number | null
  aprobadas: number | null
  reprobadas: number | null
  detalle: DetalleAsignaturaGuardada[]
}

export interface PendientesResumen {
  periodoId: number
  periodo: string
  responsables: number
  grupos: number
  estudiantes: number
}

export interface PendienteResponsable {
  funcionarioId: number | null
  /** `null` = «Sin Responsable de enseñanza». */
  responsable: string | null
  grupoId: number
  grupo: string
  periodoId: number
  periodo: string
  asignaturaId: number
  asignatura: string
  asignaturaAbrev: string | null
  causaCodigo: string
  /** Texto del motivo tal como lo manda el backend. */
  causa: string
  estudiantes: number
  esCoordinacion: boolean
  puedeRegistrarExterna: boolean
  total: number
}

export interface PendienteAsignatura {
  asignatura: string
  abrev: string | null
  causa: string
}

export interface PendienteEstudiante {
  matriculaId: number
  estudiante: string
  grupoId: number
  grupo: string
  periodoId: number
  periodo: string
  asignaturas: PendienteAsignatura[]
  cuantas: number
  /** Más de una asignatura pendiente. */
  alerta: boolean
  sinNotasNinguna: boolean
  responsables: string | null
  total: number
}

export interface SolicitudPendienteDefinitivas {
  id: number
  actividadOSesion: string
  asignatura: string
  tipo: string
  porDecidir: number
  total: number
}

export interface NotaSinCalificar {
  matriculaId: number
  estudiante: string
  asignaturaId: number
  asignatura: string
  causaCodigo: string
  causa: string
  consecuencia: string
}

/** Vista previa del modal «Guardar definitivas»; no escribe. */
export interface PrevisualizacionDefinitivas {
  grupo: string
  periodo: string
  estadoPeriodo: EstadoPeriodo
  estudiantes: number
  asignaturas: number
  asignaturasConNotaCompleta: number
  solicitudesPendientes: SolicitudPendienteDefinitivas[]
  sinCalificar: NotaSinCalificar[]
  puedeGuardar: boolean
  motivoNoPuede: string | null
}

export interface CierreDefinitivaPendiente {
  periodoAcademicoId: number
  grupoId: number
  grado: string
  grupo: string
  periodoId: number
  periodo: string
  estudiantes: number
  noCalificableDesde: string | null
  grupoEtiqueta: string
}

export type EstadoHabilitacion = "SIN_NOTA" | "SIN_ENVIAR" | "PENDIENTE"

export interface CierreHabilitacionPendiente {
  periodoAcademicoId: number
  periodoAcademico: string
  grupoId: number
  grado: string
  grupo: string
  asignaturaId: number
  asignatura: string
  responsable: string | null
  actividadId: number | null
  matriculaId: number
  estudiante: string
  estado: EstadoHabilitacion
  /** Texto del estado como lo manda el backend. */
  estadoTexto: string
  grupoEtiqueta: string
  /** `null`: la actividad de recuperación no tiene período resuelto. */
  periodoEvaluacionId: number | null
  periodoEvaluacion: string | null
  total: number
}

export interface CierreSinNotaFinal {
  matriculaId: number
  estudiante: string
  grupoId: number
  grado: string
  grupo: string
  asignaturaId: number
  asignatura: string
  funcionarioId: number | null
  /** `null` = «Sin Responsable de enseñanza». */
  responsable: string | null
  periodosSinNota: string
  causaCodigo: string
  causa: string
  puedeCerrar: boolean
  total: number
  grupoEtiqueta: string
  periodos: { id: number; nombre: string }[]
}

export interface CierreSinCalificar {
  id: number
  matriculaId: number
  asignaturaId: number
  asignatura: string
  motivo: string
}
