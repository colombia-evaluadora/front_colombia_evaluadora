import type {
  FilaActividad,
  FilaCaja,
  FilaEvolucion,
  FilaRanking,
  FilaTransicion,
  GeneroEstadistica,
  PuntoDispersion,
} from "@/features/academic-management/reports/api/types/estadistica"

type Num = number | null

const num = (v: Num | undefined): Num => (v == null ? null : Number(v))

export interface RankingRow {
  puesto: Num
  etiqueta: string | null
  n: Num
  promedio: Num
  pct_reprobacion: Num
  por_genero: { genero: string; cantidad: number; promedio: Num; promedio_pct: Num }[] | null
  fk_tmatricula: Num
  documento: string | null
  estudiante: string | null
  grupo: string | null
  genero: string | null
  ra: Num
  ganadas: Num
  perdidas: Num
  marca: string | null
  formato_valor: string | null
  es_numerico: boolean | null
  valoracion: string | null
  simbolo: string | null
}

const genero = (g: NonNullable<RankingRow["por_genero"]>[number]): GeneroEstadistica => ({
  genero: g.genero,
  cantidad: g.cantidad,
  promedio: num(g.promedio),
  promedioPct: num(g.promedio_pct),
})

export const toRanking = (r: RankingRow): FilaRanking => ({
  puesto: num(r.puesto),
  etiqueta: r.etiqueta ?? "",
  n: Number(r.n ?? 0),
  // En filas de estudiante el valor es el RA; en las de agrupación, el promedio.
  promedio: num(r.fk_tmatricula == null ? r.promedio : r.ra),
  esNumerico: r.es_numerico ?? true,
  promedioValoracion: r.valoracion,
  promedioSimbolo: r.simbolo,
  pctReprobacion: num(r.pct_reprobacion),
  porGenero: (r.por_genero ?? []).map(genero),
  matriculaId: num(r.fk_tmatricula),
  documento: r.documento ?? "",
  estudiante: r.estudiante ?? "",
  grupo: r.grupo ?? "",
  genero: r.genero ?? "",
  ganadas: num(r.ganadas),
  perdidas: num(r.perdidas),
  marca: r.marca,
  formato: r.formato_valor,
})

export interface ActividadRow {
  fk_tactividad: number
  titulo: string
  fk_tgrupo: number
  grupo: string
  n: number
  promedio: Num
  desviacion: Num
  pct_aprobacion: Num
  pct_reprobacion: Num
  es_numerico: boolean | null
  promedio_valoracion: string | null
  promedio_simbolo: string | null
  rotulo_ejecucion: string | null
}

export const toActividad = (r: ActividadRow): FilaActividad => ({
  id: `${r.fk_tactividad}-${r.fk_tgrupo}`,
  titulo: r.titulo,
  grupo: r.grupo,
  n: Number(r.n),
  promedio: num(r.promedio),
  esNumerico: r.es_numerico ?? true,
  promedioValoracion: r.promedio_valoracion,
  promedioSimbolo: r.promedio_simbolo,
  desviacion: num(r.desviacion),
  pctAprobacion: num(r.pct_aprobacion),
  pctReprobacion: num(r.pct_reprobacion),
  rotulo: r.rotulo_ejecucion ?? "",
})

export interface CajaRow {
  etiqueta: string
  n: number
  minimo: Num
  q1: Num
  mediana: Num
  q3: Num
  maximo: Num
  formato_valor: string | null
}

export const toCaja = (r: CajaRow): FilaCaja => ({
  etiqueta: r.etiqueta,
  n: Number(r.n),
  minimo: num(r.minimo),
  q1: num(r.q1),
  mediana: num(r.mediana),
  q3: num(r.q3),
  maximo: num(r.maximo),
  formato: r.formato_valor,
})

export interface DispersionRow {
  clave: number
  etiqueta: string
  pct_asistencia: number
  promedio: Num
  cuadrante: string | null
  limite_x: Num
  limite_y: Num
  formato_valor: string | null
}

export const toPunto = (r: DispersionRow): PuntoDispersion => ({
  clave: r.clave,
  etiqueta: r.etiqueta,
  asistencia: Number(r.pct_asistencia),
  promedio: num(r.promedio),
  cuadrante: r.cuadrante,
  limiteX: num(r.limite_x),
  limiteY: num(r.limite_y),
  formato: r.formato_valor,
})

export interface EvolucionRow {
  fk_tmatricula: number
  estudiante: string
  etiqueta: string | null
  grupo: string
  periodo: string
  ra: Num
  formato_valor: string | null
  es_numerico: boolean | null
  ra_valoracion: string | null
  ra_simbolo: string | null
  pct_asistencia: Num
  anotaciones_negativas: Num
}

export const toEvolucion = (r: EvolucionRow): FilaEvolucion => ({
  matriculaId: r.fk_tmatricula,
  estudiante: r.estudiante,
  marca: r.etiqueta,
  grupo: r.grupo,
  periodo: r.periodo,
  promedio: num(r.ra),
  esNumerico: r.es_numerico ?? true,
  promedioValoracion: r.ra_valoracion,
  promedioSimbolo: r.ra_simbolo,
  asistencia: num(r.pct_asistencia),
  anotacionesNegativas: num(r.anotaciones_negativas),
  formato: r.formato_valor,
})

export interface TransicionRow {
  fk_tgrupo: number
  grupo: string
  periodo_inicial: string
  periodo_final: string
  n: number
  promedio_inicial: Num
  promedio_final: Num
  promedio_inicial_pct: Num
  promedio_final_pct: Num
  es_numerico: boolean | null
  no_aprobatorios_inicial: number
  pasan: number
  pct_transicion: Num
}

export const toTransicion = (r: TransicionRow): FilaTransicion => ({
  grupoId: Number(r.fk_tgrupo),
  grupo: r.grupo,
  periodoInicial: r.periodo_inicial,
  periodoFinal: r.periodo_final,
  n: Number(r.n),
  promedioInicial: num(r.promedio_inicial),
  promedioFinal: num(r.promedio_final),
  promedioInicialPct: num(r.promedio_inicial_pct),
  promedioFinalPct: num(r.promedio_final_pct),
  esNumerico: r.es_numerico ?? true,
  noAprobatorios: Number(r.no_aprobatorios_inicial),
  pasan: Number(r.pasan),
  pctTransicion: num(r.pct_transicion),
})
