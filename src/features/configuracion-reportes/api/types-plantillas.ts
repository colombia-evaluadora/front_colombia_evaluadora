import type { SelectOption } from "@/lib/catalog-options"

import type {
  BorradorOpcion,
  CampoDocumento,
  Firmante,
  OpcionDocumento,
  PestanaDocumento,
} from "@/features/configuracion-reportes/api/types"

/** Pestañas de Plantillas base. «Encabezado y pie» no está: la especificación no trae su pantalla ni el back su endpoint (pendientes-back.md). */
export const PESTANAS_PLANTILLAS = ["DOCUMENTOS", "AVISOS", "MODELOS"] as const
export type PestanaPlantillas = (typeof PESTANAS_PLANTILLAS)[number]

export const ETIQUETA_PESTANA_PLANTILLAS: Record<PestanaPlantillas, string> = {
  DOCUMENTOS: "Documentos",
  AVISOS: "Avisos por correo",
  MODELOS: "Modelos gráficos",
}

export const ORIGENES_PLANTILLA = ["SISTEMA", "CREADO"] as const
export type OrigenPlantilla = (typeof ORIGENES_PLANTILLA)[number]

export const ETIQUETA_ORIGEN_PLANTILLA: Record<OrigenPlantilla, string> = { SISTEMA: "Sistema", CREADO: "Creado" }

export const ESTADOS_PLANTILLA = ["BORRADOR", "ACTIVO", "INACTIVO"] as const
export type EstadoPlantilla = (typeof ESTADOS_PLANTILLA)[number]

export const ETIQUETA_ESTADO_PLANTILLA: Record<EstadoPlantilla, string> = { BORRADOR: "Borrador", ACTIVO: "Activo", INACTIVO: "Inactivo" }

/** Columnas que ordena el back (`ORDEN`), por id de columna. */
export const ORDEN_PLANTILLAS = { nombre: "DOCUMENTO", modulo: "MODULO", origen: "ORIGEN", ajustadoEn: "AJUSTADO_EN" } as const
export type ColumnaOrdenable = keyof typeof ORDEN_PLANTILLAS

export interface PlantillaResumen {
  id: number
  codigo: string
  nombre: string
  modulo: string
  origen: OrigenPlantilla
  estado: EstadoPlantilla
  /** Nombres de las pestañas que ajusta cada establecimiento. */
  niveles: string[]
  firmasFijas: boolean
  ajustadoEn: number
  ultimaModificacion: string | null
  puedeActivar: boolean
  puedeEliminar: boolean
}

export interface PlantillasParams {
  buscar: string
  modulo: string
  origen: OrigenPlantilla | ""
  estado: EstadoPlantilla | ""
  orden: ColumnaOrdenable | ""
  desc: boolean
  page: number
  pageSize: number
}

export const SALIDAS = ["PDF", "EXCEL"] as const
export type Salida = (typeof SALIDAS)[number]

export const ETIQUETA_SALIDA: Record<Salida, string> = { PDF: "PDF", EXCEL: "Excel" }

/** `TAMANIO_PAPEL.VALOR` de la tarjeta: no lleva orientación ni márgenes. */
export const PAPEL_TARJETA = "tarjeta"

export interface RolOpcion {
  id: number
  nombre: string
}

export interface GeneralPlantilla {
  salidas: Salida[]
  admiteExcel: boolean
  tamanioPapel: string
  orientacion: string
  margenMm: number | null
  encabezado: boolean
  /** Solo los documentos de la plataforma pueden salir sin el encabezado del establecimiento. */
  encabezadoEditable: boolean
  pie: boolean
  firmas: boolean
  firmasFijas: boolean
  codigoQr: boolean
  admiteQr: boolean
  /** Solo en los creados: `FUENTE_DATOS_DOCUMENTO.VALOR`. */
  fuente: string
  fuenteEditable: boolean
  dirigidaA: boolean
  estados: string[]
  roles: RolOpcion[]
}

export interface NivelPlantilla {
  codigo: PestanaDocumento
  nombre: string
  admite: boolean
  encendido: boolean
  /** Por qué no se puede encender. */
  ayuda: string | null
  /** Establecimientos que lo ajustaron: al apagarlo, sus ajustes se descartan. */
  ajustadoEn: number
}

export interface PlantillaDetalle {
  /** null = documento nuevo, aún sin guardar. */
  id: number | null
  nombre: string
  modulo: string
  origen: OrigenPlantilla
  estado: EstadoPlantilla
  ultimaModificacion: string | null
  aplicaA: number
  conservan: number
  general: GeneralPlantilla
  texto: { admite: boolean; texto: string; provisional: boolean; campos: CampoDocumento[] }
  firmas: { maximo: number; firmantes: Firmante[] }
  presentacion: { admite: boolean; marcaAgua: number | null; marcaAguaNombre: string | null; modeloPredeterminado: string | null }
  opciones: { admite: boolean; opciones: OpcionDocumento[] }
  niveles: NivelPlantilla[]
}

export interface CampoFuente {
  etiqueta: string
  /** El que exige Activar (Estudiante o Funcionario). */
  principal: boolean
}

export interface FuenteDatos {
  valor: string
  nombre: string
  campos: CampoFuente[]
  estados: SelectOption<string>[]
  roles: RolOpcion[]
}

/** Todo lo que ofrecen los selectores de Plantillas base, en una llamada. */
export interface OpcionesPlantillas {
  modulos: string[]
  tamaniosPapel: SelectOption<string>[]
  orientaciones: SelectOption<string>[]
  cargos: SelectOption<string>[]
  origenesFirmante: SelectOption<string>[]
  fuentes: FuenteDatos[]
  documentosModelo: { id: number; nombre: string }[]
}

export interface BorradorGeneral {
  nombre: string
  fuente: string
  estados: string[]
  roles: number[]
  dirigidaA: boolean
  codigoQr: boolean
  estado: EstadoPlantilla
  salidas: Salida[]
  tamanioPapel: string
  orientacion: string
  margenMm: string
  encabezado: boolean
  pie: boolean
  firmas: boolean
}

export interface BorradorPlantilla {
  general: BorradorGeneral
  texto: string
  obligatorios: string[]
  firmas: Firmante[]
  marcaAgua: { id: number | null; nombre: string }
  opciones: BorradorOpcion[]
  niveles: Record<PestanaDocumento, boolean>
}

export interface AvisoCorreo {
  id: number
  codigo: string
  nombre: string
  destinatario: string
  canal: string
  asunto: string
  texto: string
  campos: string[]
  /** Distinto del original del diseño: se puede restablecer. */
  modificado: boolean
  ultimaModificacion: string | null
}

export interface AvisosParams {
  buscar: string
  destinatario: string
}

export interface ContenidoAviso {
  asunto: string
  texto: string
}

export const ESTADOS_MODELO = ["ACTIVO", "INACTIVO"] as const
export type EstadoModelo = (typeof ESTADOS_MODELO)[number]

export interface ModeloPlantilla {
  id: number
  documentoId: number
  documento: string
  nombre: string
  predeterminado: boolean
  enUso: number
  estado: EstadoModelo
  archivoId: number | null
  archivoNombre: string | null
  puedeInactivar: boolean
  puedeEliminar: boolean
}

export interface ModelosParams {
  buscar: string
  estado: EstadoModelo | ""
  predeterminado: "S" | "N" | ""
  enUso: "S" | "N" | ""
  page: number
  pageSize: number
}

export type FuenteDocumentoCreado = "MATRICULA" | "FUNCIONARIO"

/** Documento creado que el usuario puede generar desde Matrícula o Funcionarios. */
export interface DocumentoCreado {
  id: number
  nombre: string
  /** «Generar [Nombre]», como la arma el back. */
  accion: string
  dirigidaA: boolean
  /** Estados del registro en que se ofrece: `ESTADO_MATRICULA.VALOR`, o ACTIVO e INACTIVO del funcionario. */
  estados: string[]
}

export interface GenerarDocumentoVars {
  documentoId: number
  registro: { fuente: FuenteDocumentoCreado; id: number }
  dirigidaA?: string
  /** Solo si el funcionario tiene varios establecimientos. */
  establecimiento?: number | null
}
