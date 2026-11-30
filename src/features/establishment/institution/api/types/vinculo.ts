import type { EstadoVinculo } from "@/features/establishment/institution/api/schema"

/** Fila de la pestaña Vínculos de participación (informe, 2.4; sso `fn_vinculos_listar_interno`). */
export interface VinculoParticipacion {
  id: number
  establecimientoId: number
  personaId: number
  persona: string
  /** Sigla del tipo de documento (CC, TI, CE…). */
  tipoDocumento: string | null
  documento: string | null
  tipoId: number
  tipo: string
  condicion: string
  alcance: string
  estado: EstadoVinculo
  revisor: string | null
  /** `yyyy-MM-ddTHH:mm:ss` en hora de Colombia. */
  revisadoAt: string | null
  soportes: number
}

export interface VinculosParticipacion {
  rows: VinculoParticipacion[]
  totalCount: number
  pageCount: number
}

/** Matrícula histórica de la persona en el establecimiento: antecedente del exalumno. */
export interface AntecedenteMatricula {
  matriculas: number
  ultimoAnio: string | null
  ultimoGrado: string | null
}

export interface SoporteVinculo {
  archivoId: number
  nombre: string
  peso: number | null
}

export interface HistorialVinculo {
  estado: EstadoVinculo
  fecha: string
  usuario: string | null
  motivo: string | null
}

export interface VinculoDetalle {
  id: number
  establecimientoId: number
  establecimiento: string
  personaId: number
  persona: string
  tipoDocumento: string | null
  documento: string | null
  tipoId: number
  tipo: string
  /** EXALUMNO o PERSONA_EXTERNA. */
  tipoValor: string
  condicion: string
  alcance: string
  estado: EstadoVinculo
  revisor: string | null
  revisorId: number | null
  revisadoAt: string | null
  motivoRechazo: string | null
  registradoAt: string
  antecedente: AntecedenteMatricula | null
  soportes: SoporteVinculo[]
  historial: HistorialVinculo[]
}

/** Persona que ya existe en la plataforma (sin datos de contacto). */
export interface PersonaVinculo {
  personaId: number
  nombre: string
  antecedente: AntecedenteMatricula | null
}

/** Datos de una persona nueva: se crea sin acceso a la plataforma (la cuenta la resuelve Comunicaciones). */
export interface PersonaNuevaVinculo {
  tipoDocumento: number
  documento: string
  primerNombre: string
  segundoNombre: string
  primerApellido: string
  segundoApellido: string
  correo: string
  telefono: string
}

export interface VinculosParams {
  /** Solo para el Superadministrador, que elige el establecimiento. */
  establecimientoId?: number
  search?: string
  tipoId?: number
  estado?: EstadoVinculo
  sortBy?: string
  sortDesc?: boolean
  pageIndex: number
  pageSize: number
}
