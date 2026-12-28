import type { SolicitudAprobacionAsistencia } from "@/features/academic-management/asistencia/api/types/asistencia"
import type { EvidenciaAlternativa } from "@/features/planeador/api/types/cuestionario"

/** Fila de `GET /aprobaciones/pendientes` (snake_case del back). */
export type SolicitudPendienteRow = SolicitudAprobacionAsistencia & {
  pk_tsolicitud_aprobacion: number
  tipo_nombre: string | null
  lote: number | null
  lote_total: number | null
  lote_por_decidir: number | null
  puede_resolver: boolean | null
}

export interface SolicitudPendiente {
  pkSolicitud: number
  tipo: string
  tipoNombre: string
  estado: string
  grupo: string
  asignatura: string | null
  actividad: string | null
  solicitante: string | null
  /** yyyy-MM-dd */
  fechaSolicitud: string
  lote: number
  loteTotal: number
  lotePorDecidir: number
  puedeResolver: boolean
  /** La fila tal como llegó: `agruparPorSesion` de asistencia la consume así. */
  origen: SolicitudPendienteRow
}

export type EstadoSolicitud = "PENDIENTE" | "APROBADA" | "RECHAZADA"

/** Valor de una nota en la solicitud; `nota` es null cuando la escala es cualitativa. */
export interface NotaSolicitud {
  nota: number | null
  porcentaje: number | null
  valoracion: string | null
}

export interface ResultadoSolicitud {
  detalle?: unknown
}

/** `anterior`/`propuesto`: cada tipo de solicitud rellena solo lo suyo. */
export interface ValorSolicitud extends Partial<NotaSolicitud> {
  /** Corrección que elimina el resultado. */
  eliminar?: boolean
  capturas?: { operacion: string; estado?: string }[]
  resultado?: ResultadoSolicitud | null
  notaOriginal?: NotaSolicitud | null
  notaRecuperacion?: NotaSolicitud | null
  notaFinal?: NotaSolicitud | null
  observacion?: string | null
  momento?: string | null
  enlace?: string | null
  evidencias?: number[] | null
}

export interface SolicitudEstudiante {
  pkSolicitud: number
  pkActividadEstudiante: number
  fkMatricula: number
  estudiante: string
  estado: EstadoSolicitud
  motivo: string | null
  motivoResolucion: string | null
  aprobador: string | null
  fechaResolucion: string | null
  anterior: ValorSolicitud | null
  propuesto: ValorSolicitud | null
  tablaObjeto?: string
  primeraIncorporacion?: boolean
  /** Null si la solicitud no es de un resultado de cuestionario. */
  cuestionario?: SolicitudCuestionario | null
}

export interface SolicitudCuestionario {
  intento: number | null
  esAlternativa: boolean
  versionAlternativa: boolean
  /** Null si es un medio alternativo. */
  numeroVersion?: number | null
  evidencia?: EvidenciaAlternativa | null
}

export interface ModoCalculoSolicitud {
  calculo: string | null
  aplicacion: string | null
  notaMaxima: number | null
  ponderacion: number | null
}

export interface SolicitudAprobacion {
  pkSolicitud: number
  lote: number
  tipo: string
  tipoNombre: string
  estado: EstadoSolicitud
  fkActividad: number
  actividad: string
  fkGrupo: number
  grupo: string
  grado: string
  fkAsignatura: number
  asignatura: string
  fkPeriodoEvaluacion: number
  periodo: string
  periodoCalificable: boolean
  solicitante: string
  fechaSolicitud: string
  total: number
  porDecidir: number
  nivel: string | null
  enfoque: "EVALUATIVO" | "FORMATIVO" | null
  modoCalculo: ModoCalculoSolicitud | null
  puedeResolver: boolean
  solicitudes: SolicitudEstudiante[]
}

export type DecisionSolicitud = "aprobar" | "rechazar"
