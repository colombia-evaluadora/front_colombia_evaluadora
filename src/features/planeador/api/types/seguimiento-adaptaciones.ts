/** Código de `APLICACION_ADAPTACION` que sirve el back; `null` = pendiente de registrar. */
export type AplicacionCodigo = "APLICADA" | "PARCIAL" | "NO_APLICADA"

/** Evidencia del resultado del estudiante, como la sirve el back; `id` es lo que recibe `EVIDENCIAS`. */
export interface EvidenciaAplicacionRow {
  id: string
  tipo: "ARCHIVO" | "ENLACE"
  nombre: string
  fk_tarchivo: number | null
  url: string | null
}

export interface EvidenciaAplicacion {
  id: string
  tipo: "ARCHIVO" | "ENLACE"
  nombre: string
  url: string | null
}

/** Fila de `GET /planeador/actividades/:ID/adaptaciones/seguimiento`. */
export interface SeguimientoAdaptacionRow {
  pk_tactividad_adaptacion_estudiante: number
  pk_tactividad_adaptacion: number
  numero: number
  tipo: string
  descripcion: string | null
  estudiante: string
  aplicacion_codigo: AplicacionCodigo | null
  aplicacion: string | null
  fecha_aplicacion: string | null
  observacion: string | null
  registrado_por: string | null
  registrado_en: string | null
  correcciones: number
  puede_registrar: boolean
  puede_corregir: boolean
  total_count: number
  /** Evidencias de referencia del registro; vacío si está pendiente. */
  evidencias?: EvidenciaAplicacionRow[] | null
}

export interface SeguimientoAdaptacion {
  /** `PK_TACTIVIDAD_ADAPTACION_ESTUDIANTE`: el que llevan registrar, corregir e historial. */
  id: number
  adaptacionId: number
  numero: number
  tipo: string
  descripcion: string | null
  estudiante: string
  aplicacionCodigo: AplicacionCodigo | null
  aplicacion: string | null
  /** `yyyy-MM-dd`. */
  fechaAplicacion: string | null
  observacion: string | null
  registradoPor: string | null
  registradoEn: string | null
  correcciones: number
  puedeRegistrar: boolean
  puedeCorregir: boolean
  evidencias: EvidenciaAplicacion[]
}

/** Fila de `GET .../adaptaciones-estudiante/:ID/historial`. */
export interface CorreccionAplicacionRow {
  pk_correccion: number
  fecha: string
  autor: string | null
  aplicacion_anterior: string | null
  aplicacion_nueva: string | null
  resultado_anterior: string | null
  resultado_nuevo: string | null
  motivo: string | null
}

export interface CorreccionAplicacion {
  id: number
  fecha: string
  autor: string | null
  aplicacionAnterior: string | null
  aplicacionNueva: string | null
  resultadoAnterior: string | null
  resultadoNuevo: string | null
  motivo: string | null
}

export interface SeguimientoAdaptacionesResult {
  rows: SeguimientoAdaptacion[]
  totalCount: number
}

export interface SeguimientoAdaptacionesParams {
  actividadId: number
  buscar?: string
  size: number
  offset: number
  /** Columna de `ORDEN_SEGUIMIENTO`; sin ella, el orden de captura. */
  ordenPor?: string
  ordenAsc?: boolean
}
