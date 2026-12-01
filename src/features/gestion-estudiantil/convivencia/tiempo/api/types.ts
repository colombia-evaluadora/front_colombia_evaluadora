/** Contrato de `/gestion-estudiantil/convivencia/en-el-tiempo/*` (snake_case del backend). */

export type ModoTiempo = "COMPLETO" | "TERRITORIAL" | "GRUPO"
export type TipoSituacion = "TIPO_I" | "TIPO_II" | "TIPO_III"

export interface AccesoTiempo {
  modo: ModoTiempo
  enmascara: boolean
  ve_semanas: boolean
  ve_llamados: boolean
  ve_mapa: boolean
  ve_balance: boolean
  tipos_fijos: TipoSituacion[] | null
  grupos_fijos: number[] | null
  puede_ver_parametros: boolean
  puede_editar_parametros: boolean
  puede_exportar: boolean
}

/** Filtros del cuerpo; los arrays vacíos se mandan como `null` (sin filtrar). */
export interface FiltrosTiempo {
  sedes: number[]
  jornadas: number[]
  grupos: number[]
  anos: number[]
  periodosAcademicos: number[]
  periodosEvaluacion: number[]
  tipos: TipoSituacion[]
}

export const FILTROS_TIEMPO_VACIOS: FiltrosTiempo = {
  sedes: [],
  jornadas: [],
  grupos: [],
  anos: [],
  periodosAcademicos: [],
  periodosEvaluacion: [],
  tipos: [],
}

export interface SemanaTiempo {
  semana: string
  tipo_i: number | null
  tipo_ii: number | null
  tipo_iii: number | null
  total: number | null
  tipo_ii_etiqueta: string | null
  tipo_iii_etiqueta: string | null
  filtros_ignorados: boolean
}

export interface LlamadoRepetido {
  fk_tmatricula: number
  estudiante_nombre: string
  grado_grupo: string
  situaciones: number
  ultimo_caso_fecha: string | null
  ultimo_caso_id: number | null
  ultimo_caso_numero: string | null
  total_count: number
}

/** `dia`: 1 = domingo; `franja_inicio`: hora de inicio de la franja de dos horas. La fila `sin_hora` cuenta aparte. */
export interface CeldaMapa {
  dia: number | null
  franja_inicio: number | null
  cantidad: number
  sin_hora: boolean
}

export interface BalanceGrupo {
  fk_tgrupo: number
  grupo: string
  situaciones: number
  anotaciones_negativas: number
  anotaciones_positivas: number
  reconocimientos: number
  negativas: number
  positivas: number
}

export interface ParametrosTiempo {
  fk_testablecimiento: number
  llamados_repetidos: number
  predeterminado: number
  puede_editar: boolean
}

export interface BarraTarjeta {
  semana: string
  cantidad: number
  cifra_total: number
  solo_tipo_i: boolean
}

export const LLAMADOS_MIN = 1
export const LLAMADOS_MAX = 20
