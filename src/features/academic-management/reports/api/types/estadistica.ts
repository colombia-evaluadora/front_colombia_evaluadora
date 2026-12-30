/** Tipos de la Estadística de rendimiento (`POST /informes/estadistica/*`). */

export type TipoOpcionEstadistica =
  | "SEDE"
  | "ANIO"
  | "JORNADA"
  | "PERIODO_ACADEMICO"
  | "PERIODO_EVALUACION"
  | "GRUPO"
  | "ESTABLECIMIENTO"
  | "AGRUPAR_POR"
  | "MOSTRAR"

export interface OpcionEstadistica {
  tipo: TipoOpcionEstadistica
  id: number
  valor: string | null
  nombre: string
  padreId: number | null
  extra: Record<string, unknown>
  orden: number
}

export interface RotulosEstadistica {
  area: string
  ejecucion: string
  ejecucionPlural: string
  instrumento: string
}

export interface FiltrosOpcionesEstadistica {
  establecimientos: number[]
  sedes: number[]
  anio: number | null
  jornadas: number[]
  periodosAcademicos: number[]
  grupos: number[]
}

export type TipoAvisoEstadistica =
  | "GRUPO_FORMATIVO"
  | "PERIODO_SIN_DEFINITIVAS"
  | "CALIFICADO_CON_DEFINITIVAS"
  | "TRANSICION_INSUFICIENTE"

export interface AvisoEstadistica {
  tipo: TipoAvisoEstadistica
  mensaje: string
  grupoId: number | null
  grupo: string | null
  periodoId: number | null
  rotulos: RotulosEstadistica
}

export interface SeleccionEstadistica {
  grupos: number[]
  periodos: number[]
}

/** Un valor de nota homologado: numérico, o su valoración cuando la escala no lo es. */
export interface NotaEstadistica {
  promedio: number | null
  esNumerico: boolean
  promedioValoracion: string | null
  promedioSimbolo: string | null
}

export interface FilaRanking extends NotaEstadistica {
  puesto: number | null
  etiqueta: string
  n: number
  pctReprobacion: number | null
  porGenero: GeneroEstadistica[]
  matriculaId: number | null
  documento: string
  estudiante: string
  grupo: string
  genero: string
  ganadas: number | null
  perdidas: number | null
  marca: string | null
  formato: string | null
}

export interface FilaActividad extends NotaEstadistica {
  id: string
  titulo: string
  grupo: string
  n: number
  desviacion: number | null
  pctAprobacion: number | null
  pctReprobacion: number | null
  rotulo: string
}

export interface FilaCaja {
  etiqueta: string
  n: number
  minimo: number | null
  q1: number | null
  mediana: number | null
  q3: number | null
  maximo: number | null
  formato: string | null
}

export interface PuntoDispersion {
  clave: number
  etiqueta: string
  asistencia: number
  promedio: number | null
  cuadrante: string | null
  limiteX: number | null
  limiteY: number | null
  formato: string | null
}

export interface FilaEvolucion extends NotaEstadistica {
  matriculaId: number
  estudiante: string
  marca: string | null
  grupo: string
  periodo: string
  asistencia: number | null
  anotacionesNegativas: number | null
  formato: string | null
}

/** Transición de un grupo: promedios del primer y el último período; las cuentas suman los pares consecutivos. */
export interface FilaTransicion {
  grupoId: number
  grupo: string
  periodoInicial: string
  periodoFinal: string
  n: number
  promedioInicial: number | null
  promedioFinal: number | null
  promedioInicialPct: number | null
  promedioFinalPct: number | null
  esNumerico: boolean
  noAprobatorios: number
  pasan: number
  pctTransicion: number | null
}

export interface TramoDistribucion {
  valoracion: string
  cantidad: number
  porcentaje: number
}

export interface GeneroEstadistica {
  genero: string
  cantidad: number
  promedio: number | null
  promedioPct: number | null
}

export interface FilaTablaEstadistica {
  /** 0 = total; 1..6 = nivel de la agrupación. */
  nivel: number
  etiquetas: (string | null)[]
  n: number
  promedio: number | null
  esNumerico: boolean
  promedioValoracion: string | null
  promedioSimbolo: string | null
  distribucion: TramoDistribucion[]
  conPerdidas: number
  sinPerdidas: number
  pctAprobacion: number | null
  pctReprobacion: number | null
  porGenero: GeneroEstadistica[]
  pctTransicion: number | null
  rotulos: RotulosEstadistica
}

export interface NodoEstadistica {
  clave: string
  fila: FilaTablaEstadistica
  hijos: NodoEstadistica[]
}
