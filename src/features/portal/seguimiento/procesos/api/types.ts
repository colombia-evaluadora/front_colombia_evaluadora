export type EstadoProceso =
  | "EN_DESCARGOS"
  | "POR_DECIDIR"
  | "DECIDIDO"
  | "EN_RECURSO"
  | "EN_FIRME"
  | "ARCHIVADO"
  | "CERRADO"

export type GravedadCargo = "Leve" | "Grave" | "Muy grave"

export interface ArchivoProceso {
  archivoId: number
  nombre: string
  tamano: number | null
}

export interface PruebaCargo {
  descripcion: string
  archivo: ArchivoProceso | null
}

export interface CargoProceso {
  orden: number
  codigo: string
  nombre: string
  gravedad: GravedadCargo
  norma: string
  descripcion: string
  pruebas: PruebaCargo[]
}

/** Estado de recibo de una notificación: lo confirma el acudiente en el portal o lo registra el establecimiento. */
export interface ReciboNotificacion {
  notificacionId: number | null
  puedeConfirmar: boolean
  recibidoEl: string | null
}

export interface ComunicacionCargos extends ReciboNotificacion {
  comunicadoEl: string | null
  plazoDescargos: string | null
  pruebas: PruebaCargo[]
  items: CargoProceso[]
}

export interface SancionProceso {
  nombre: string
  fechaInicio: string | null
  fechaFin: string | null
  detalle: string
}

export interface DecisionProceso extends ReciboNotificacion {
  notificadaEl: string | null
  /** Solo llega sin notificación real. */
  decididaEl: string | null
  limiteRecursos: string | null
  instancia: string
  fecha: string
  cargosProbados: number[]
  motivacion: string
  acto: ArchivoProceso | null
  sanciones: SancionProceso[]
  plazoRecursosDias: number | null
}

export interface RecursoProceso extends ReciboNotificacion {
  tipo: string
  fechaPresentacion: string
  resueltoEl: string | null
  resultado: string
  instancia: string
  motivacion: string
  acto: ArchivoProceso | null
}

/** Un proceso disciplinario con lo que se comunica al acudiente (W.12), sin anulados. */
export interface ProcesoDisciplinario {
  id: number
  numero: string
  fechaApertura: string
  estado: EstadoProceso
  cargos: ComunicacionCargos | null
  decision: DecisionProceso | null
  recursos: RecursoProceso[]
}
