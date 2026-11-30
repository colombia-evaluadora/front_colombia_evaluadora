/**
 * Una herramienta externa de los espacios académicos con el proveedor del establecimiento (informe, 2.5;
 * Regla 118). Las tres filas (documentos colaborativos, sesiones de audio y video y pizarra) salen de la Lista
 * de Valores HERRAMIENTA_ESPACIO; sin `configuracionId` está Sin configurar.
 */
export interface HerramientaExterna {
  /** `pk_lista_valor` de la herramienta en HERRAMIENTA_ESPACIO. */
  herramientaId: number
  /** DOCUMENTOS, SESIONES o PIZARRA. */
  codigo: string
  herramienta: string
  /** Proveedor activo; null = Sin configurar. */
  configuracionId: number | null
  proveedor: string | null
  dominios: string[]
  urlCrear: string | null
  configuradaPor: string | null
  configuradoAt: string | null
}

export interface ProveedorFormValues {
  proveedor: string
  dominios: string[]
  urlCrear: string
  declaracion: boolean
}
