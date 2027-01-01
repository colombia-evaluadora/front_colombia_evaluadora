export type EstadoPiar = "BORRADOR" | "VIGENTE" | "REVISION_CONCLUIDA" | "CERRADO"

export interface PiarFiltros {
  sede: string
  jornada: string
  grado: string
  estado: string
  /** "" (Todos), "YO", "SIN_PROFESIONAL" o el id de un funcionario (`FK_PROFESIONAL_CARGO`). */
  profesional: string
}

export const FILTROS_VACIOS: PiarFiltros = { sede: "", jornada: "", grado: "", estado: "", profesional: "" }

export const PROFESIONAL_YO = "YO"
export const PROFESIONAL_SIN = "SIN_PROFESIONAL"

/** Fila de `fn_piar_listar_interno` (V601). */
export interface PiarRow {
  id: number
  fk_tmatricula: number
  estudiante_nombre: string
  documento: string | null
  grado_grupo: string
  sede_nombre: string | null
  jornada_nombre: string | null
  condicion: string | null
  estado_codigo: EstadoPiar
  estado_nombre: string
  fecha_elaboracion: string
  ajustes: number
  por_mapear: number
  seguimientos_pendientes: number
  trasladado: boolean
  fk_tgrado: number
  grado_nombre: string
  puede_modificar?: boolean
  puede_cargar_acta?: boolean
  puede_cerrar?: boolean
  puede_anular?: boolean
  total_count: number
  /** Profesional de orientación a cargo vigente; NULL = Sin profesional a cargo. */
  fk_tfuncionario_cargo?: number | null
  profesional_cargo?: string | null
  puede_asignar_profesional?: boolean
  puede_tomar_a_cargo?: boolean
}

/** Fila de `GET /inclusion/profesional-cargo/opciones/funcionarios`. */
export interface FuncionarioOpcion {
  id: number
  nombre: string
}

/** Fila de `fn_piar_aviso_sin_piar` (Regla 28). */
export interface SinPiarRow {
  fk_tmatricula: number
  estudiante_nombre: string
  grado_grupo: string
  condicion: string | null
  fecha_limite: string | null
  vencido: boolean
  tiene_borrador: boolean
  fk_tpiar_borrador: number | null
}

export interface ArchivoRef {
  id: number
  nombre: string
}

export interface Seguimiento {
  id: number
  fk_tperiodo_evaluacion: number
  periodo_nombre: string
  avance: string
  fk_resultado?: number | null
  resultado?: string | null
  fk_decision?: number | null
  decision?: string | null
  registra: string | null
  fecha: string
}

export interface Evidencia {
  id: number
  fecha: string
  descripcion: string
  archivos: ArchivoRef[]
}

export interface Ajuste {
  id: number
  fk_tasignatura: number | null
  asignatura_nombre: string | null
  transversal: boolean
  por_mapear: boolean
  asignatura_origen: string | null
  tipo_ajuste: { id: number; nombre: string }
  tipo_barrera: { id: number; nombre: string } | null
  tipo_adaptacion: { id: number; nombre: string }
  especificacion: string | null
  barrera_concreta: string | null
  meta: string
  ajuste: string
  recursos: string | null
  apoyos_requeridos: string | null
  productos_apoyo: string | null
  seguimientos: Seguimiento[]
  adaptaciones_planeadas?: {
    actividad: string
    fecha: string | null
    aplicacion?: string
    fecha_aplicacion?: string | null
    observacion_aplicacion?: string | null
    registrado_por?: string | null
    /** Texto del ajuste con el que se planeó, si desde entonces cambió. */
    ajuste_usado?: string | null
  }[]
  /** Solo con acceso sensible: el docente no las recibe. */
  evidencias?: Evidencia[]
}

export interface Cobertura {
  fk_tasignatura: number
  asignatura_nombre: string
  cobertura: "PENDIENTE_REVISION" | "CON_AJUSTES" | "SIN_AJUSTES"
  cobertura_nombre: string
  justificacion: string | null
  revisado_en: string | null
  revisado_por: string | null
}

export interface Participante {
  id: number
  tipo_persona: string
  fk_tfuncionario: number | null
  fk_testudiante: number | null
  fk_tpadre: number | null
  externo_identificacion: string | null
  fecha_firma: string | null
  fk_tarchivo_firma: number | null
  nombre: string | null
  calidad: { id: number; codigo: string; nombre: string }
  otra_calidad: string | null
  compromisos: string | null
  debe_firmar: boolean
  estado_firma: string | null
  /** Entrega de la copia firmada a esta persona (Regla 41). */
  copia_fecha: string | null
  copia_fk_medio: number | null
}

export interface VersionActual {
  id: number
  numero: string
  estado: { codigo: string; nombre: string }
  fecha_acuerdo: string | null
  compromisos_establecimiento: string | null
  compromisos_familia: string | null
  acta: ArchivoRef | null
  acordada_en: string | null
  /** Solo llega cuando todos los firmantes tienen su copia. */
  copia: { fecha: string; medio: string; registra: string | null } | null
  firmantes_faltantes: string[] | null
  participantes: Participante[]
}

export interface ActividadFamiliar {
  id: number
  actividad: string
  descripcion: string
  frecuencia: string
  responsable: string
  fecha_revision: string
  resultado: string | null
  fecha_resultado: string | null
  fuente_resultado: string | null
}

/** Expediente de `fn_piar_detalle_interno`: sin `ve_sensible` solo llegan cabecera y ajustes (Regla 1). */
export interface PiarDetalle {
  id: number
  estado: { id: number; codigo: EstadoPiar; nombre: string }
  estudiante: { fk_tmatricula: number; fk_testudiante: number; nombre: string; grado_grupo: string }
  fecha_elaboracion: string
  elabora: { id: number; nombre: string } | null
  activado_en: string | null
  fk_tpiar_origen: number | null
  cierre: { motivo: string; cerrado_en: string; informe_anual: string | null } | null
  anulacion: { anulada: boolean; anulado_en?: string; motivo?: string; anula?: string } | null
  ve_sensible: boolean
  informe_anual_exigido?: boolean
  es_preescolar?: boolean
  solo_consulta?: boolean
  fk_tpiar_anterior?: number | null
  origen?: { id: number; establecimiento: string; periodo: string } | null
  condicion: string | null
  periodo_academico: string | null
  ajustes: Ajuste[]
  datos_existentes?: { identificacion: string | null; sede: string | null; jornada: string | null; convive_acudiente: string | boolean | null; fecha_ingreso: string | null; repitente: string | boolean | null; nuevo: string | boolean | null }
  conclusion?: { sintesis: string; recomendaciones: string; fecha_conclusion: string; fecha_proxima_revision: string; responsable: string | null } | null
  justificacion_condicion?: string | null
  voz?: {
    gustos_intereses: string | null
    expectativas_estudiante: string | null
    fuente_expectativas_estudiante: string | null
    expectativas_familia: string | null
    fuente_expectativas_familia: string | null
  }
  caracterizacion?: { fortalezas: string | null; barreras: string | null; apoyos_utiles: string | null; productos_apoyo: string | null }
  valoracion_pedagogica?: string | null
  redes_apoyo?: { id: number; tipo_integrante: { id: number; nombre: string }; fk_tpadre?: number | null; persona_institucion: string | null; relacion: string | null; apoyo: string | null }[]
  informes_profesionales?: { id: number; fk_tarchivo: number; nombre: string; orden: number }[]
  antecedentes?: { id: number; necesidad: string; fecha: string; fuente: string; descripcion: string; apoyo_jornada: string | null; responsable: { id: number; nombre: string } }[]
  documentos_externos?: { id: number; tipo: { id: number; nombre: string }; institucion: string; fecha_documento: string; fecha_recepcion: string; archivo: ArchivoRef }[]
  cobertura?: Cobertura[]
  actividades_familiares?: ActividadFamiliar[]
  activacion_faltantes?: string[] | null
  acudiente?: { fk_tpadre: number; nombre: string; tiene_cuenta: boolean } | null
  version_actual?: VersionActual | null
  /** Banderas de `fn_piar_acciones_interno` (V601): el gate y el estado ya resueltos para quien consulta. */
  puede_modificar?: boolean
  puede_activar?: boolean
  puede_cerrar?: boolean
  puede_concluir_revision?: boolean
  puede_nueva_version?: boolean
  puede_actualizar_acuerdo?: boolean
  puede_registrar_copia_familia?: boolean
  puede_anular?: boolean
  puede_registrar_seguimiento?: boolean
  puede_modificar_actividades?: boolean
  puede_registrar_resultado_actividad?: boolean
  puede_registrar_expediente?: boolean
  puede_emitir?: boolean
}

export interface Actualizacion {
  id: number
  tipo_cambio: string
  tipo_cambio_nombre: string
  que_cambio: string
  por_que: string
  aplica_desde: string
  valores_anteriores: Record<string, unknown>
  valores_nuevos: Record<string, unknown>
  fk_tarchivo_soporte: number | null
  soporte_nombre: string | null
  puede_cargar_documento?: boolean
  registrado_en: string
  registra: string | null
}

export interface VersionHistorial {
  id: number
  numero: string
  estado: { codigo: string; nombre: string }
  fecha_acuerdo: string | null
  acordada_en: string | null
  fk_tarchivo_acta: number | null
  creada_en: string
  acta_nombre: string | null
  puede_cargar_documento?: boolean
  /** Firmantes que faltan en una versión Pendiente de acuerdo (p. ej. ORIENTACION, DOCENTE). */
  firmantes_faltantes?: string[] | null
  autor: string | null
  conclusion: { sintesis: string; recomendaciones: string; fecha_conclusion: string; fecha_proxima_revision: string; responsable: string | null } | null
  actualizaciones: Actualizacion[]
}

/** El docente recibe `ajustes`; los roles de la Regla 1, `versiones`. */
export interface PiarHistorial {
  versiones?: VersionHistorial[]
  ajustes?: { id: number; asignatura_nombre: string; ajuste: string; creado_en: string; quitado_en: string | null; seguimientos: { periodo_nombre: string; avance: string; fecha: string }[] }[]
}

export interface MatriculaDisponible {
  fk_tmatricula: number
  estudiante_nombre: string
  documento: string | null
  grado_grupo: string
  condicion: string | null
  tiene_condicion: boolean
  sede: string | null
  jornada: string | null
  acudiente: string | null
  convive_acudiente: string | null
  fecha_ingreso: string | null
  repitente: string | null
  fk_tpiar_anterior: number | null
  talento: string | null
  periodo_nombre: string | null
  periodo_anio: number | null
}

export interface AsignaturaOpcion {
  fk_tasignatura: number
  nombre: string
  cobertura: string
  cobertura_nombre: string
  ajustes: number
}

export interface PeriodoEvaluacionOpcion {
  fk_tperiodo_evaluacion: number
  nombre: string
  fecha_inicio: string
  fecha_fin: string
  tiene_seguimiento: boolean
}

export interface ParticipanteOpcion {
  tipo_persona: string
  fk_tfuncionario: number | null
  fk_testudiante: number | null
  fk_tpadre: number | null
  nombre: string
  calidad_sugerida: string | null
  detalle: string | null
}

export type ClasificacionCambio = "CORRECCION_FORMA" | "CAMBIO_SUSTANCIAL"
export type EstadoVersionAjuste = "ACORDADA" | "PENDIENTE_ACUERDO" | "REEMPLAZADA"

/** Una versión de `GET /piar/:ID/ajustes/versiones` (`fn_piar_ajustes_versiones_interno`, V607.8). */
export interface VersionAjuste {
  id: number
  version: number
  ajuste: string
  clasificacion: ClasificacionCambio | null
  motivo: string | null
  estado: EstadoVersionAjuste
  /** `true` = la versión que rige. */
  rige: boolean
  autor: string | null
  fecha: string
  rige_desde: string | null
  valores_anteriores: Record<string, unknown>
  valores_nuevos: Record<string, unknown>
}

/** FIC.8: un ajuste con más de una versión o con una pendiente de acuerdo. */
export interface AjusteVersiones {
  /** Id del ajuste que rige. */
  fk_tpiar_ajuste: number
  fk_tasignatura: number | null
  area: string
  hay_pendiente: boolean
  versiones: VersionAjuste[]
}

export interface AtencionEscalamiento {
  id: number
  fecha: string
  accion: string
  responsable: string | null
  registra: string | null
}

/** FIC.7: `GET /piar/ajustes/:ID/escalamiento` (`fn_piar_escalamiento_detalle_interno`). */
export interface Escalamiento {
  fk_tpiar_ajuste: number
  fk_tpiar: number
  fk_tseguimiento: number
  estudiante: string
  grado_grupo: string
  estado_piar: string
  area: string
  ajuste: string
  periodo_evaluacion: string
  avance: string
  resultado: string | null
  decision: string | null
  escalado_en: string
  escalado_por: string | null
  /** `false`: un Mantener o Modificar posterior ya cerró la alerta. */
  abierto: boolean
  atenciones: AtencionEscalamiento[]
}

/** Fila de ASG.2 (`sin-profesional`) y LIS.4 (`aviso-sede-sin-responsable`): sin datos clínicos. */
export interface AvisoSedeRow {
  fk_testablecimiento: number
  fk_tsede: number
  sede_nombre: string
  fk_tlv_jornada: number
  jornada_nombre: string
  fk_tmatricula: number
  estudiante_nombre: string
  grado_grupo: string
  condicion: string | null
  /** Estado del PIAR o `SIN_PIAR`. */
  piar_estado: string
  fk_tpiar: number | null
  puede_tomar_a_cargo?: boolean
  puede_asignar_profesional?: boolean
}
