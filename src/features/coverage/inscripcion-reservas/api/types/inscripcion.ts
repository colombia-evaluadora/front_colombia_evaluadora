import type { InscripcionSocioeconomico } from "@/features/coverage/inscripcion-reservas/api/types/socioeconomico"
import type { CreateMatriculaInput } from "@/features/coverage/matricula/api/types/matricula"
import type { AutorizacionEstablecimiento } from "@/features/autorizacion-datos/api/types"

// Inscripciones del establecimiento (Cobertura Educativa, Sección 3.3).

export const ESTADOS_OPCION = [
  "PENDIENTE",
  "EN_LISTA_ESPERA",
  "ADMITIDA",
  "NO_ADMITIDA",
  "DESCARTADA",
] as const
export type EstadoOpcion = (typeof ESTADOS_OPCION)[number]

/** Estados que la lista muestra por defecto: los que aún se pueden admitir. */
export const ESTADOS_OPCION_POR_DEFECTO: EstadoOpcion[] = ["PENDIENTE", "EN_LISTA_ESPERA"]

export const ESTADOS_INSCRIPCION = [
  "INSCRITA",
  "EN_LISTA_ESPERA",
  "POR_ELEGIR",
  "ADMITIDA",
  "NO_ADMITIDA",
  "ANULADA",
] as const
export type EstadoInscripcion = (typeof ESTADOS_INSCRIPCION)[number]

export const SITUACIONES_EDAD = [
  "EN_EDAD",
  "PREEXTRAEDAD",
  "EXTRAEDAD",
  "BAJA_EDAD",
  "SIN_CALCULAR",
] as const
export type SituacionEdad = (typeof SITUACIONES_EDAD)[number]

export type Desempate = "SORTEO" | "ORDEN_INSCRIPCION"

/** Una fila = la opción de una inscripción en el grado y la jornada elegidos. */
export interface OpcionInscripcion {
  id: string
  inscripcionId: string
  /** Orden de admisión (Regla 28). */
  posicion: number
  numeroInscripcion: string
  aspirante: string
  documento: string
  documentosIncompletos: boolean
  /** Qué documentos faltan, para el texto emergente de la marca. */
  documentosFaltantes: string[]
  /** Criterio de prioridad cumplido; null si no cumple ninguno. */
  prioridad: string | null
  numeroSorteo: string | null
  preferencia: number
  estadoOpcion: EstadoOpcion
  estadoInscripcion: EstadoInscripcion
  situacionEdad: SituacionEdad
  /** Cantidad de opciones de la inscripción (para Ampliar: menos de tres). */
  totalOpciones: number
  /**
   * Regla 81: el acudiente no autorizó el tratamiento de datos a este establecimiento.
   * Aspirante, documento, documentos faltantes y situación de edad llegan vacíos.
   */
  sinAutorizacion: boolean
  /** Admitida al liberarse un cupo (C.3.INS.1a; Regla 28): marca «Desde lista de espera». */
  desdeListaEspera?: boolean
  /** Estado de la reserva de una opción Admitida (3.3). */
  estadoReserva?: "RESERVADA" | "LIBERADA" | "MATRICULADA" | null
  /** La inscripción tiene una opción Admitida en otro establecimiento (3.3). */
  otroEstablecimiento?: boolean
}

export interface InscripcionesFilters {
  grado: string
  jornada?: string
  q?: string
  estados?: EstadoOpcion[]
}

export interface InscripcionesQueryRequest {
  filters: InscripcionesFilters
  pageIndex: number
  pageSize: number
}

export interface InscripcionesQueryResponse {
  rows: OpcionInscripcion[]
  pageCount: number
  totalCount: number
  /** null sin filas: el back lo repite por fila. */
  cuposDisponibles: number | null
}

/** Grupo de admisión y lo que la lista necesita de su configuración (Sección 3.7). */
export interface GrupoAdmision {
  id: string
  /** Establecimiento que consulta; solo con el backend real. */
  establecimientoId?: number
  anio: number
  modalidad: string
  ciclo: number
  desempate: Desempate
  /** Fecha de cierre de inscripción: el sorteo se ejecuta ese día. */
  fechaCierre: string
  sorteoEjecutado: boolean
  grados: string[]
  jornadas: string[]
}

/** Opción de cupo dentro del detalle de una inscripción (hasta tres). */
export interface OpcionCupoInscripcion {
  /** PK de la opción: Elegir opción trabaja sobre ella. */
  id: string
  preferencia: number
  establecimiento: string
  sede: string
  jornada: string
  /** Ids guardados: Editar los reenvía sin pasar por la cascada, que tras el cierre ya no los lista. */
  periodoId?: number
  gradoId?: number
  numeroSorteo: string | null
  estado: EstadoOpcion
  /** null si los datos están restringidos (Regla 81). */
  hermanoVerificado: boolean | null
  redistribucion?: boolean
  /** Por qué no se puede quitar (Regla 27); null = se puede. */
  motivoNoQuitar?: string | null
}

export type RevisionSoporte = "SOPORTADO" | "SIN_REVISAR" | "SIN_ARCHIVO" | "RECHAZADO"

export interface SoporteInscripcion {
  id: string
  nombre: string
  /** Nombre del archivo, o "N archivos" si hay varios; null si no hay. */
  archivo: string | null
  revision: RevisionSoporte
}

export interface InscripcionDetalle {
  id: string
  numeroInscripcion: string
  /** Regla 81: sin autorización para este establecimiento; personas, soportes y hermano llegan vacíos. */
  datosRestringidos: boolean
  autorizaciones: AutorizacionEstablecimiento[]
  grado: string
  estado: EstadoInscripcion
  documentoHermano: string | null
  opciones: OpcionCupoInscripcion[]
  /** Con un sorteo hecho ya no se reordenan las opciones (Regla 27). */
  ordenFijo?: boolean
  estudiante: {
    tipoDocumento: string
    documento: string
    genero: string
    primerNombre: string
    segundoNombre: string | null
    primerApellido: string
    segundoApellido: string | null
    fechaNacimiento: string
    paisOrigen: string
    lugarExpedicion: string
    lugarNacimiento: string
    etnia: string
    lenguaMaterna: string
    condicionMigratoria: string
    telefono: string
    email: string
    direccion: string
    barrio: string
    ubicacion: string
    lugarResidencia: string
    /** Ids para precargar Editar; vacíos si no hay dato. */
    municipioDocumentoId: string
    municipioNacimientoId: string
    municipioResidenciaId: string
    etniaId: string
    estratoId: string
    sisbenId: string
    tipoSangreId: string
  }
  acudiente: {
    parentesco: string
    tipoDocumento: string
    documento: string
    nombre: string
    primerApellido: string
    segundoApellido: string | null
    telefono: string
    email: string
    direccion: string
    lugarResidencia: string
    lugarExpedicion: string
    municipioDocumentoId: string
    municipioResidenciaId: string
    profesion: string
    entidad: string
    direccionEntidad: string
    telefonoEntidad: string
    cargoEntidad: string
  }
  soportes: SoporteInscripcion[]
  /** Datos socioeconómicos guardados al inscribir; null si no hay o están restringidos. */
  socioeconomico: InscripcionSocioeconomico | null
}

/** Opción elegida al editar: hasta tres, en orden de preferencia. */
export interface OpcionCupoInput {
  establecimiento: string
  sede: string
  jornada: string
  /** Opción ya guardada: se envía tal cual. */
  guardada?: { periodo: number; grado: number }
  redistribucion?: boolean
  motivoNoQuitar?: string | null
}

/** Body de Editar inscripción: los datos de la persona y el grado con sus opciones. */
export interface EditarInscripcionInput {
  id: string
  /** Mismas secciones que la matrícula (`CreateMatriculaInput` sin `academic`). */
  datos: Omit<CreateMatriculaInput, "academic">
  paisOrigen: string
  lenguaMaterna: string
  condicionMigratoria: string
  grado: string
  opciones: OpcionCupoInput[]
  foto: File | null
  /** null = no tiene hermano en los establecimientos de las opciones. */
  documentoHermano: string | null
  /** Autorización de tratamiento de datos (Ley 1581): opcional, solo al crear (Regla 81). */
  autorizaDatos: boolean
}

/** Lista publicable del sorteo (Sección 3.7, Regla 53): sin datos personales, en orden de admisión. */
export interface ListaSorteo {
  establecimiento: { nombre: string; dane: string; nit: string; municipio: string }
  grupoAdmision: string
  grado: string
  /** null = todas las jornadas. */
  jornada: string | null
  fechaSorteo: string
  /** yyyy-MM-dd'T'HH:mm */
  generadoEl: string
  rows: {
    posicion: number
    numeroInscripcion: string
    prioridad: string | null
    numeroSorteo: string | null
    estadoOpcion: EstadoOpcion
  }[]
}
