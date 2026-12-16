/** Estados de un documento emitido (B.8.LIS.1). */
export const ESTADOS_DOCUMENTO = {
  VIGENTE: "Vigente",
  REEMPLAZADO: "Reemplazado",
  ANULADO: "Anulado",
} as const

export type EstadoDocumento = keyof typeof ESTADOS_DOCUMENTO

/** Los documentos con QR (Administración del Sistema, Regla 21), con el nombre que devuelve el back. */
export const TIPOS_DOCUMENTO = [
  "Informe de período",
  "Informe narrativo de período",
  "Informe final",
  "Informe narrativo final",
  "Constancia de estudio",
  "Constancia de reserva de cupo",
  "Carné estudiantil",
  "Certificado de calificaciones",
  "Folio del Libro de registro",
  "Acta de graduación",
  "Diploma",
  "Certificado de estudios",
  "Certificado de servicio social",
  "Mención de honor",
] as const

/** Un cambio de estado del documento: «15/04/2027 10:42 · Emitido · Vigente». */
export interface HistorialDocumento {
  /** `null`: el back no guarda cuándo cambió (la anulación de la matrícula). */
  fecha: string | null
  texto: string
}

/** Consultas de la página de verificación en un día (B.8.LIS.1). */
export interface ConsultaVerificacion {
  fecha: string
  consultas: number
  /** «Ver el contenido (1)» u otro uso además de verificar; `null` si no hubo. */
  otrosUsos: string | null
}

export interface DocumentoEmitido {
  codigo: string
  tipo: string
  estudiante: string
  documentoEstudiante: string
  gradoGrupo: string
  periodo: string
  generadoEn: string
  generadoPor: string
  estado: EstadoDocumento
  consultas: number
  historial: HistorialDocumento[]
  consultasDetalle: ConsultaVerificacion[]
}

export interface DocumentosFiltros {
  /** Código o estudiante. */
  q: string
  sede: string
  jornada: string
  tipo: string
  estado: string
  desde: string
  hasta: string
}

export interface DocumentosPagina {
  rows: DocumentoEmitido[]
  totalCount: number
  pageCount: number
}
