export type EstadoLicencia =
  | "PENDIENTE_ACTIVACION"
  | "PROGRAMADA"
  | "VIGENTE"
  | "VENCIDA"
  | "SUSPENDIDA"
  | "NO_VALIDA"

export type ModalidadAlojamiento = "ADMINISTRADO_SOLINCES" | "INFRAESTRUCTURA_CLIENTE"

export interface ModuloLicencia {
  codigo: string
  nombre: string
  submodulos: { codigo: string; nombre: string }[]
}

export interface Licencia {
  estado: EstadoLicencia
  cliente: string
  modalidad: ModalidadAlojamiento
  /** yyyy-MM-dd, en la zona horaria de la contratación. */
  fechaInicio: string
  fechaFin: string
  zonaHoraria: string
  cupoContratado: number
  cupoUtilizado: number
  cupoEnTramite: number
  /** ISO con hora; null si la instalación nunca se ha comunicado. */
  ultimaComunicacion: string | null
  /** false cuando la última comunicación falló: la fecha pasa a ser «sin conexión desde». */
  conectado: boolean
  version: number
  modulos: ModuloLicencia[]
}

export const CUPO_ADICIONAL_MAX = 99999
export const MOTIVO_MIN = 10
export const MOTIVO_MAX = 500
