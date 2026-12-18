import type { AdjuntoMensaje, Mencion } from "@/features/comunicaciones/chat/api/types"

/**
 * Bloque 4 del Planeador: códigos de la Lista de Valores HERRAMIENTA_ESPACIO (sso V571.3). Documentos,
 * sesiones y pizarra son externas: solo se ofrecen si el establecimiento de la actividad les configuró
 * proveedor (Regla 57, `fn_espacio_herramientas_disponibles(actividad)`).
 */
export type HerramientaEspacio = "CHAT" | "FORO" | "ENCUESTAS" | "EQUIPOS" | "DOCUMENTOS" | "SESIONES" | "PIZARRA"

/** Herramienta que el docente puede habilitar, con su nombre de la Lista de Valores. */
export interface HerramientaDisponible {
  codigo: HerramientaEspacio
  nombre: string
}
export type EstadoEspacio = "POR_ABRIR" | "ABIERTO" | "SOLO_LECTURA"
export type RolEspacio = "PROPIETARIO" | "ESTUDIANTE" | "EX_ESTUDIANTE" | "SUPERVISOR"

export interface EspacioResumen {
  id: number
  actividadId: number
  actividad: string
  asignatura: string
  grupo: string | null
  docente: string
  fechaInicio: string | null
  fechaCierre: string | null
  estado: EstadoEspacio
  rol: RolEspacio
}

export interface Silenciado {
  usuarioId: number
  nombre: string
  motivo: string
  fecha: string
}

export interface EspacioDetalle {
  espacio: EspacioResumen
  herramientas: HerramientaEspacio[]
  /** Con historial: su pestaña sigue visible aunque se haya deshabilitado. */
  conContenido: HerramientaEspacio[]
  puedeEscribir: boolean
  puedeAdministrar: boolean
  silenciado: boolean
  silenciados: Silenciado[]
  /** La actividad tiene Cuestionario en línea habilitado (W.19.CUE.1). */
  cuestionario?: boolean
}

export interface ConfiguracionEspacio {
  espacioId: number | null
  herramientas: HerramientaEspacio[]
  tieneContenido: boolean
  puedeEditar: boolean
  /** Las que se pueden habilitar (internas + externas con proveedor del establecimiento), en el orden de la lista. */
  disponibles: HerramientaDisponible[]
}

export interface Participante {
  usuarioId: number
  nombre: string
  rol: "PROPIETARIO" | "ESTUDIANTE"
}

export interface MaterialEspacio {
  id: number
  tipo: string | null
  url: string | null
  archivoId: number | null
  archivoNombre: string | null
  descripcion: string | null
  /** Bytes del archivo (tarchivo.peso); null en enlaces. */
  peso?: number | null
}

export interface Participacion {
  id: number
  autorId: number
  autor: string
  esPropia: boolean
  texto: string | null
  fecha: string
  editada: boolean
  fijada: boolean
  retirada: boolean
  oculta: boolean
  /** Solo le llega al docente propietario. */
  motivoOculta: string | null
  /** Del autor y dentro de los 15 minutos (reloj del servidor). */
  editable: boolean
  adjuntos: AdjuntoMensaje[]
  menciones: Mencion[]
  meMenciona: boolean
}
