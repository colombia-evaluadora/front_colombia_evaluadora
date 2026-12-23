export interface ObservacionPortal {
  id: number
  fecha: string
  titulo: string
  texto: string
}

/** Observaciones de un Período de Evaluación (W.9), sin autor. */
export interface ObservacionesDelPeriodo {
  periodoId: number
  nombre: string
  anio: number | null
  observaciones: ObservacionPortal[]
}
