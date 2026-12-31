/** Contrato de `/gestion-estudiantil/inclusion/historia-escolar` (V607.14 a V607.16). */
export const HISTORIA = "/gestion-estudiantil/inclusion/historia-escolar"

export interface HistoriaFiltros {
  sede: string
  jornada: string
  grado: string
  /** Id del funcionario responsable de custodia. */
  custodia: string
  /** "" (Todos), "true" o "false". */
  faltantes: string
}

export const FILTROS_VACIOS: HistoriaFiltros = { sede: "", jornada: "", grado: "", custodia: "", faltantes: "" }

/** Fila de `fn_historia_listar`. Las banderas `puede_*` son lo único que decide las acciones. */
export interface HistoriaRow {
  id: number
  fk_testudiante: number
  fk_tmatricula: number
  estudiante_nombre: string
  documento: string | null
  fk_tgrado: number
  grado_grupo: string
  fk_tsede: number
  sede_nombre: string
  fk_tlv_jornada: number
  jornada_nombre: string
  fk_tpiar: number | null
  piar_estado_codigo: string | null
  piar_estado_nombre: string | null
  faltantes: string[]
  total_faltantes: number
  ultima_actualizacion: string | null
  fk_tfuncionario_custodia: number | null
  custodia_nombre: string | null
  recepcion_pendiente: boolean
  entrega_pendiente: boolean
  puede_cambiar_custodia: boolean
  puede_confirmar_recepcion: boolean
  puede_registrar_entrega: boolean
  total_count: number
}

/** `fn_historia_resumen`: SIN_HISTORIAS (HIS.1b) frente a SIN_RESULTADOS (HIS.1c). */
export interface HistoriaResumen {
  total_alcance: number
  total_filtrado: number
  hay_filtros: boolean
  estado: string
}

/** `fn_historia_obtener` (HIS.2): llega como `{ resultado }`. */
export interface HistoriaDetalle {
  id: number
  estudiante: { fk_testudiante: number; fk_tmatricula: number; nombre: string; grado_grupo: string | null }
  fk_tsede: number
  fk_tlv_jornada: number
  piar: { id: number; estado_codigo: string; tiene_informe_anual: boolean; informe_anual_exigido: boolean } | null
  custodia: { fk_tfuncionario: number | null; nombre: string | null }
  faltantes: string[]
  ultima_actualizacion: string | null
  recepcion: { id: number; establecimiento_origen: string; enviada_en: string; confirmada_en: string | null; observacion: string | null } | null
  entrega: { id: number; fecha_entrega: string; medio: string; otro_medio: string | null } | null
  retiro_sin_traslado: boolean
  solo_lectura: boolean
  acciones: { cambiar_custodia: boolean; confirmar_recepcion: boolean; registrar_entrega: boolean }
  contenido?: HistoriaContenido | null
  /** Regla 15: lo del establecimiento del que vino, en solo lectura; `null` si no hubo traslado. */
  contenido_origen?: HistoriaContenido | null
}

/** Los soportes que reúne la historia (5.4); cada archivo se abre por el acceso a archivos de siempre. */
export interface HistoriaContenido {
  piares: { id: number; periodo_academico: string | null; estado_codigo: string; estado_nombre: string; version: string | number | null; consultable?: boolean }[]
  actas: { id: number; tipo?: "ACTA" | "ACTUALIZACION"; fk_tpiar: number; version: string | number | null; fecha: string | null; fk_tarchivo: number | null; archivo_nombre: string | null }[]
  seguimientos: { id: number; fk_tpiar: number; ajuste: string | null; periodo: string | null; fecha: string | null; decision: string | null }[]
  informes_anuales: { fk_tpiar: number; periodo_academico: string | null; texto: string | null; tipo: string | null }[]
  informes_profesionales: { id: number; fk_tpiar: number; nombre: string; fecha: string | null; fk_tarchivo: number | null }[]
  certificado_medico: { fk_tarchivo: number | null; nombre: string; fecha: string | null } | null
  copias: { id: number; fk_tpiar: number; firmante: string | null; calidad: string | null; fecha: string | null; medio: string | null }[]
}

/** Lo que necesitan los modales: sirve la fila del listado y el detalle. */
export interface HistoriaObjetivo {
  id: number
  estudiante: string
}

export const TEXTO_FALTANTE: Record<string, string> = {
  ACTA_SIN_FIRMAR: "Acta de acuerdo firmada",
  SEGUIMIENTO_PENDIENTE: "Seguimiento del último período de evaluación cerrado",
  COPIA_PENDIENTE: "Copia pendiente de algún firmante",
  INFORME_ANUAL: "Informe anual",
  ENTREGA_FAMILIA_PENDIENTE: "Entrega a la familia pendiente",
}
