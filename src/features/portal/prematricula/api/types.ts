/** Decisión de la prematrícula (lista DECISION_PREMATRICULA, sso V502): el `valor` del catálogo. */
export type DecisionPrematricula = "CONTINUA" | "SOLICITA_TRASLADO" | "SE_RETIRA"

export type EstadoReserva = "RESERVADA" | "SIN_CONTINUIDAD" | "LIBERADA" | "MATRICULADA"

export type EstadoTraslado = "PENDIENTE" | "ACEPTADO" | "RECHAZADO" | "CANCELADO"

/** Datos del traslado guardados en la reserva del origen (3.2.1). */
export interface TrasladoPrematricula {
  destinoId: number | null
  destino: string
  fueraPlataforma: boolean
  motivoId: number | null
  motivo: string
  sedePreferidaId: number | null
  sedePreferida: string
  jornadaPreferidaId: number | null
  jornadaPreferida: string
  tieneHermano: boolean
  documentoHermano: string
  compartirSoportes: boolean
  observacion: string
  estado: EstadoTraslado | null
  estadoNombre: string
  /** ISO. */
  solicitadoAt: string | null
  motivoRechazo: string
}

/** La reserva de la prematrícula (`fn_reserva_obtener_interno`), lo que el portal muestra. */
export interface ReservaPrematricula {
  id: number
  establecimiento: string
  decision: DecisionPrematricula | null
  motivoRetiroId: number | null
  motivoRetiro: string
  grado: string
  sede: string
  jornada: string
  estado: EstadoReserva
  estadoNombre: string
  confirmadaAcudiente: boolean
  /** ISO. */
  confirmadaAt: string | null
  motivoLiberacion: string | null
  motivoLiberacionNombre: string
  /** `yyyy-MM-dd`. */
  fechaLiberacion: string | null
  traslado: TrasladoPrematricula | null
}

/** `GET /cobertura-academica/prematricula/:ID` (la matrícula del estudiante elegido). */
export interface Prematricula {
  matriculaId: number
  estudiante: string
  establecimientoId: number
  gradoActual: string
  grupoActual: string
  jornadaActual: string
  gradoSiguiente: string
  /** No renovación del cupo (Gestión Estudiantil, Regla 36): sin Continúa (W.5.EXC.1). */
  noRenovacion: boolean
  /** Habilitar reserva de cupos en su período de continuidad: sin ella, el acudiente no la diligencia. */
  enLinea: boolean
  /** Último día en que el acudiente la confirma, cambia o cancela (`yyyy-MM-dd`); después, solo lectura. */
  plazo: string | null
  plazoVencido: boolean
  reserva: ReservaPrematricula | null
}

export interface DestinoTraslado {
  id: number
  nombre: string
}

export interface UbicacionDestino {
  sedeId: number
  sede: string
  jornadaId: number
  jornada: string
}

export interface OpcionCatalogo {
  id: number
  valor: string
  nombre: string
}
