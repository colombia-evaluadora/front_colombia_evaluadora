import type { EstadoReporte } from "@/features/configuracion-reportes/api/types-reportes-externos"

export const LIMITES_CALIDAD = {
  umbralMin: 2,
  umbralMax: 999,
  corteNombreMin: 3,
  corteNombreMax: 60,
  edadMin: 0,
  edadMax: 99,
} as const

export interface VersionCalidad {
  id: number
  version: string
  vigenteDesde: string | null
  cortes: number
  estado: EstadoReporte
  versionActiva: string | null
  siguienteVersion: string | null
  puedeModificar: boolean
  puedeActivar: boolean
  puedeEliminar: boolean
  puedeNuevaVersion: boolean
}

export interface CorteCalidad {
  nombre: string
  mes: number
  dia: number
}

export interface EdadCalidad {
  grado: number
  gradoNombre: string
  edadMinima: number
  edadMaxima: number
}

export interface CicloCalidad {
  grado: number
  gradoNombre: string
  edadMinima: number
}

export interface DetalleCalidad {
  id: number
  version: string
  estado: EstadoReporte
  vigenteDesde: string | null
  umbral: number
  puedeModificar: boolean
  cortes: CorteCalidad[]
  edades: EdadCalidad[]
  ciclos: CicloCalidad[]
}

/** Lo que se edita en una fila, como texto: el número vacío no se confunde con 0. */
export interface CorteValores {
  nombre: string
  mes: string
  dia: string
}

export interface EdadValores {
  grado: string
  edadMinima: string
  edadMaxima: string
}

export interface CicloValores {
  grado: string
  edadMinima: string
}

export interface CalidadValores {
  vigenteDesde: string
  umbral: string
  cortes: CorteValores[]
  edades: EdadValores[]
  ciclos: CicloValores[]
}

export interface ResultadoNuevaVersionCalidad {
  id: number
  version: string
}
