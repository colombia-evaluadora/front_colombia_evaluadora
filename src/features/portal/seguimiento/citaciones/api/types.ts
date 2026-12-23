export type EstadoCitacion = "PROGRAMADA" | "CONFIRMADA" | "ASISTIO" | "NO_ASISTIO" | "CANCELADA"

/** Una citación al acudiente (W.10). Sin el resumen de la reunión (Regla 25). */
export interface Citacion {
  id: number
  fechaHora: string
  lugar: string
  motivo: string
  estado: EstadoCitacion
  puedeConfirmar: boolean
}
