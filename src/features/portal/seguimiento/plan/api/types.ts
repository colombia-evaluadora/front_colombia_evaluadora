export type EstadoPlan =
  | "PROPUESTO"
  | "ACTIVO"
  | "EN_SEGUIMIENTO"
  | "SUPERADO"
  | "INCUMPLIDO"
  | "CERRADO_MATRICULA"
  | "ANULADO"

export type EstadoAccionPlan = "PENDIENTE" | "CUMPLIDA" | "VENCIDA"

export interface AccionPlan {
  id: number
  tipo: string
  descripcion: string
  plazo: string | null
  estado: EstadoAccionPlan
}

/** El plan preventivo que ve el acudiente: sin valoración ni nivel de riesgo (Regla 5). */
export interface PlanPreventivo {
  id: number
  objetivo: string
  estado: EstadoPlan
  fechaInicio: string | null
  fechaFinPrevista: string | null
  fechaAceptacion: string | null
  puedeAceptar: boolean
  acciones: AccionPlan[]
}

export interface ActividadPiar {
  id: number
  actividad: string
  frecuencia: string
  responsable: string
  fechaRevision: string | null
  resultado: string
}

/** Acuerdos familiares del PIAR: solo la versión Acordada vigente, solo lectura (W.13.PIA.1). */
export interface AcuerdosPiar {
  version: { numero: string; fechaAcuerdo: string; estado: string; compromisosFamilia: string } | null
  actividades: ActividadPiar[]
}
