/** Situación de cada usuario frente a su ingreso; la decide el servidor. */
export const ESTADOS_INGRESO = {
  RECIENTE: "Ingresó",
  AUSENTE: "Más de 30 días sin ingresar",
  NUNCA: "Nunca ha ingresado",
  SIN_REGISTRO: "Sin registro",
} as const

export type EstadoIngreso = keyof typeof ESTADOS_INGRESO

/** «Han ingresado» reúne a los recientes y a los que llevan más de 30 días sin volver. */
export const FILTROS_ESTADO = {
  INGRESARON: "Han ingresado",
  AUSENTE: ESTADOS_INGRESO.AUSENTE,
  NUNCA: "Nunca han ingresado",
  SIN_REGISTRO: ESTADOS_INGRESO.SIN_REGISTRO,
} as const

export type FiltroEstado = keyof typeof FILTROS_ESTADO

export interface UsuarioIngreso {
  id: number
  nombre: string
  documento: string | null
  correo: string | null
  telefono: string | null
  roles: string
  establecimientos: string | null
  cuentaActivada: boolean
  primerIngreso: string | null
  ultimoIngreso: string | null
  estado: EstadoIngreso
}

export interface IngresosFiltros {
  q: string
  estado: FiltroEstado | ""
  rol: string
  establecimiento: string
}

export interface ResumenIngresos {
  total: number
  ingresaron: number
  ausentes: number
  nunca: number
  sinRegistro: number
  /** Los roles que tiene a la vista quien consulta, para el filtro. */
  roles: { codigo: string; nombre: string }[]
}

export interface IngresosPagina {
  rows: UsuarioIngreso[]
  totalCount: number
  pageCount: number
}
