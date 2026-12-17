export const ESTADOS_REPORTE = ["BORRADOR", "ACTIVO", "INACTIVO"] as const
export type EstadoReporte = (typeof ESTADOS_REPORTE)[number]

export const ETIQUETA_ESTADO_REPORTE: Record<EstadoReporte, string> = {
  BORRADOR: "Borrador",
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
}

export const PESTANAS_REPORTES = ["REPORTES", "CALIDAD"] as const
export type PestanaReportes = (typeof PESTANAS_REPORTES)[number]

export const ETIQUETA_PESTANA_REPORTES: Record<PestanaReportes, string> = {
  REPORTES: "Reportes externos",
  CALIDAD: "Parámetros de calidad",
}

/** Columnas que ordena el back (`ORDEN`), por id de columna. */
export const ORDEN_REPORTES = { nombre: "nombre", sistemaDestino: "sistema", unidad: "unidad", version: "version", estado: "estado" } as const
export type ColumnaOrdenReporte = keyof typeof ORDEN_REPORTES

export const LIMITES_REPORTE = {
  nombreMin: 3,
  nombreMax: 100,
  sistemaMin: 3,
  sistemaMax: 100,
  periodicidadMax: 100,
  ordenMin: 1,
  ordenMax: 40,
  encabezadoMax: 60,
  formatoColumnaMax: 30,
  codigoExternoMax: 30,
} as const

export interface ReporteResumen {
  id: number
  codigo: string
  nombre: string
  sistemaDestino: string
  unidadId: number
  unidad: string
  version: string
  estado: EstadoReporte
  vigenteDesde: string | null
  versionActiva: string | null
  siguienteVersion: string
  puedeModificar: boolean
  puedeActivar: boolean
  puedeEliminar: boolean
  puedeNuevaVersion: boolean
  puedeInactivar: boolean
}

export interface ReportesParams {
  buscar: string
  estado: EstadoReporte | ""
  unidad: number | null
  orden: ColumnaOrdenReporte | ""
  desc: boolean
  page: number
  pageSize: number
}

export interface ColumnaReporte {
  id: number
  orden: number
  encabezado: string
  datoId: number
  campo: string
  datoNombre: string
  formato: string
  obligatorio: boolean
  sensible: boolean
  esLista: boolean
  equivalenciasTotal: number
  equivalenciasConCodigo: number
  sinEquivalencia: number
}

export interface ReporteDetalle {
  id: number
  codigo: string
  nombre: string
  sistemaDestino: string
  unidadId: number
  unidad: string
  formatoId: number
  formato: string
  periodicidad: string
  vigenteDesde: string | null
  version: string
  estado: EstadoReporte
  versionActiva: string | null
  siguienteVersion: string
  puedeModificar: boolean
  columnas: ColumnaReporte[]
}

export interface DatoOpcion {
  id: number
  campo: string
  nombre: string
  esLista: boolean
  sensible: boolean
}

export interface Equivalencia {
  valorId: number
  nombre: string
  codigoOficial: string
  codigoColumna: string
  codigoEfectivo: string
  sinEquivalencia: boolean
}

export interface CabeceraReporteValores {
  nombre: string
  sistemaDestino: string
  unidad: string
  formato: string
  periodicidad: string
  vigenteDesde: string
}

export interface ColumnaValores {
  orden: string
  encabezado: string
  dato: string
  formato: string
  obligatorio: boolean
}

export interface ResultadoActivacion {
  activada: { id: number; version: string }
  inactivada: { id: number; version: string } | null
}

export interface ReporteCreado {
  id: number
  codigo: string
  version: string
}

export interface OpcionLista {
  id: number
  valor: string
  nombre: string
}
