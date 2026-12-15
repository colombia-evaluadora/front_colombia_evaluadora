import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import type {
  AvisoEstadistica,
  FilaTablaEstadistica,
  FiltrosOpcionesEstadistica,
  GeneroEstadistica,
  OpcionEstadistica,
  RotulosEstadistica,
  SeleccionEstadistica,
  TipoAvisoEstadistica,
  TipoOpcionEstadistica,
  TramoDistribucion,
} from "@/features/academic-management/reports/api/types/estadistica"
import type { EndpointEstadistica } from "@/features/academic-management/reports/utils/estadistica-vista"

/** De quién es la estadística: Informes (coordinación) o el Planeador (mis actividades, con otro prefijo de ruta). */
export type OrigenEstadistica = "informes" | "planeador"

const RAIZ = ["informes", "estadistica"] as const

export const estadisticaKeys = {
  all: RAIZ,
  opciones: (f: FiltrosOpcionesEstadistica) => [...RAIZ, "opciones", f] as const,
  contexto: (s: SeleccionEstadistica) => [...RAIZ, "contexto", s] as const,
  vista: (endpoint: EndpointEstadistica, filtros: Record<string, unknown>, origen: OrigenEstadistica = "informes") =>
    [origen, "estadistica", endpoint, filtros] as const,
}

/** El Planeador llama «actividad» (singular) a lo que Informes llama «actividades». */
export const rutaEstadistica = (origen: OrigenEstadistica, endpoint: EndpointEstadistica) =>
  `/${origen}/estadistica/${origen === "planeador" && endpoint === "actividades" ? "actividad" : endpoint}`

export interface OpcionRow {
  tipo: TipoOpcionEstadistica
  pk: number
  valor: string | null
  nombre: string
  fk_padre: number | null
  extra: Record<string, unknown> | null
  orden: number
}

interface RotulosRow {
  rotulo_area: string | null
  rotulo_ejecucion: string | null
  rotulo_ejecucion_plural: string | null
  rotulo_instrumento: string | null
}

interface AvisoRow extends RotulosRow {
  tipo: TipoAvisoEstadistica
  mensaje: string
  fk_tgrupo: number | null
  grupo: string | null
  fk_tperiodo_evaluacion: number | null
}

interface GeneroRow {
  genero: string
  cantidad: number
  promedio: number | null
  promedio_pct: number | null
}

interface FilaTablaRow extends RotulosRow {
  nivel: number
  etiqueta_1: string | null
  etiqueta_2: string | null
  etiqueta_3: string | null
  etiqueta_4: string | null
  etiqueta_5: string | null
  etiqueta_6: string | null
  n: number
  promedio: number | null
  es_numerico: boolean | null
  promedio_valoracion: string | null
  promedio_simbolo: string | null
  distribucion: TramoDistribucion[] | null
  con_perdidas: number | null
  sin_perdidas: number | null
  pct_aprobacion: number | null
  pct_reprobacion: number | null
  por_genero: GeneroRow[] | null
  pct_transicion?: number | null
}

export const toOpcion = (row: OpcionRow): OpcionEstadistica => ({
  tipo: row.tipo,
  id: Number(row.pk),
  valor: row.valor,
  nombre: row.nombre,
  padreId: row.fk_padre == null ? null : Number(row.fk_padre),
  extra: row.extra ?? {},
  orden: row.orden,
})

const toRotulos = (row: RotulosRow): RotulosEstadistica => ({
  area: row.rotulo_area ?? "",
  ejecucion: row.rotulo_ejecucion ?? "",
  ejecucionPlural: row.rotulo_ejecucion_plural ?? "",
  instrumento: row.rotulo_instrumento ?? "",
})

export const toAviso = (row: AvisoRow): AvisoEstadistica => ({
  tipo: row.tipo,
  mensaje: row.mensaje,
  grupoId: row.fk_tgrupo,
  grupo: row.grupo,
  periodoId: row.fk_tperiodo_evaluacion,
  rotulos: toRotulos(row),
})

const toGenero = (row: GeneroRow): GeneroEstadistica => ({
  genero: row.genero,
  cantidad: row.cantidad,
  promedio: row.promedio,
  promedioPct: row.promedio_pct,
})

export const toFilaTabla = (row: FilaTablaRow): FilaTablaEstadistica => ({
  nivel: row.nivel,
  etiquetas: [row.etiqueta_1, row.etiqueta_2, row.etiqueta_3, row.etiqueta_4, row.etiqueta_5, row.etiqueta_6],
  n: Number(row.n),
  promedio: row.promedio == null ? null : Number(row.promedio),
  esNumerico: row.es_numerico ?? true,
  promedioValoracion: row.promedio_valoracion,
  promedioSimbolo: row.promedio_simbolo,
  distribucion: row.distribucion ?? [],
  conPerdidas: Number(row.con_perdidas ?? 0),
  sinPerdidas: Number(row.sin_perdidas ?? 0),
  pctAprobacion: row.pct_aprobacion == null ? null : Number(row.pct_aprobacion),
  pctReprobacion: row.pct_reprobacion == null ? null : Number(row.pct_reprobacion),
  porGenero: (row.por_genero ?? []).map(toGenero),
  pctTransicion: row.pct_transicion == null ? null : Number(row.pct_transicion),
  rotulos: toRotulos(row),
})

const lista = (ids: number[]) => (ids.length > 0 ? ids : null)

/** `POST /informes/estadistica/opciones`: filtros y listas del Anexo A en filas; el alcance sale de quien pregunta. */
export async function fetchOpcionesEstadistica(f: FiltrosOpcionesEstadistica): Promise<OpcionEstadistica[]> {
  const rows = await evalCol.postRows<OpcionRow>("/informes/estadistica/opciones", {
    FILTERS: {
      FK_TESTABLECIMIENTOS: lista(f.establecimientos),
      FK_TSEDES: lista(f.sedes),
      ANIO: f.anio,
      FK_TLV_JORNADAS: lista(f.jornadas),
      FK_TPERIODOS_ACADEMICOS: lista(f.periodosAcademicos),
      FK_TGRUPOS: lista(f.grupos),
    },
  })
  return rows.map(toOpcion)
}

export function useOpcionesEstadisticaQuery(f: FiltrosOpcionesEstadistica) {
  return useQuery({
    queryKey: estadisticaKeys.opciones(f),
    queryFn: () => fetchOpcionesEstadistica(f),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  })
}

/** `POST /informes/estadistica/contexto`: avisos de la selección (grupo formativo, sin definitivas…). */
export async function fetchContextoEstadistica(s: SeleccionEstadistica): Promise<AvisoEstadistica[]> {
  const rows = await evalCol.postRows<AvisoRow>("/informes/estadistica/contexto", {
    FILTERS: { FK_TGRUPOS: s.grupos, PERIODOS: s.periodos },
  })
  return rows.map(toAviso)
}

export function useContextoEstadisticaQuery(s: SeleccionEstadistica | null) {
  return useQuery({
    queryKey: estadisticaKeys.contexto(s ?? { grupos: [], periodos: [] }),
    queryFn: () => fetchContextoEstadistica(s!),
    enabled: s != null,
  })
}

/** `POST /informes/estadistica/<endpoint>` con los `FILTERS` de la vista; las filas se mapean en cada hook. */
export function useVistaEstadisticaQuery<Row, T>(
  endpoint: EndpointEstadistica,
  filtros: Record<string, unknown>,
  mapear: (row: Row) => T,
  origen: OrigenEstadistica = "informes",
) {
  return useQuery({
    queryKey: estadisticaKeys.vista(endpoint, filtros, origen),
    queryFn: async () => {
      const rows = await evalCol.postRows<Row>(rutaEstadistica(origen, endpoint), { FILTERS: filtros })
      return rows.map(mapear)
    },
    placeholderData: keepPreviousData,
  })
}
