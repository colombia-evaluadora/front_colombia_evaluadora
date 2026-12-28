import { useQuery, useQueryClient } from "@tanstack/react-query"

import { fetchTodasLasActividadesMias } from "@/features/planeador/api/query/use-actividades-mias-query"
import { filtrarActividades, nombreInstrumento, statsLocales } from "@/features/planeador/lib/planeador-sin-red"
import { useConnectivity } from "@/lib/offline/use-connectivity"

import { evalCol } from "@/lib/eval-col-client"
import type { ActividadStatus } from "@/features/planeador/api/types/actividad"
import {
  paresToQueryParam,
  type ActividadTabPair,
} from "@/features/planeador/api/query/use-actividades-tabs-query"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import {
  conAlcance,
  setAlcanceQuery,
  usePlaneadorDocenteScope,
  type PlaneadorAlcanceParams,
} from "@/features/planeador/hooks/use-planeador-docente-scope"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

/**
 * `GET /planeador/actividades/stats` (V250, ver colección Postman
 * `planeador-pantalla-principal`) — contadores del docente autenticado
 * (resuelto del token; `?funcionario=` opcional cuando un Super Admin o
 * Coordinador mira el planeador de otro docente) para las 4 cards de
 * resumen. Se usan los alias de siempre de la fila (`pending`=por calificar,
 * `in_progress`=en curso, `cancelled`=retrasadas, `completed`) más
 * `programadas` y `asistencias_pendientes`.
 */
export interface ActividadesStatsRow {
  programadas?: number
  pending: number
  in_progress: number
  completed: number
  cancelled: number
  asistencias_pendientes?: number
}

export type ActividadesStatsCounts = Record<ActividadStatus, number> & {
  /** `null` sin red: las clases pendientes de asistencia no se derivan del listado guardado. */
  asistenciasPendientes: number | null
}

export function toActividadesStatsCounts(row: ActividadesStatsRow | undefined): ActividadesStatsCounts {
  return {
    programada: row?.programadas ?? 0,
    "en-curso": row?.in_progress ?? 0,
    "por-calificar": row?.pending ?? 0,
    retrasada: row?.cancelled ?? 0,
    completada: row?.completed ?? 0,
    asistenciasPendientes: row?.asistencias_pendientes ?? 0,
  }
}

export interface UseActividadesStatsParams extends PlaneadorAlcanceParams {
  /** Texto libre e instrumento (`pk_lista_valor`) del buscador: las 4 tarjetas
   *  cuentan lo mismo que lista el rail. El estado no se manda: cada tarjeta
   *  ES un estado (la página apaga las demás cuando hay uno elegido). */
  search?: string
  instrumento?: number
  /** Pestaña de Rótulo de Ejecución activa (ver `use-actividades-mias-query.ts`)
   *  — sin esto las 4 tarjetas sumaban todos los rótulos del docente y no
   *  cambiaban al moverse entre pestañas. */
  gradoAsignaturaPares?: ActividadTabPair[]
  /** Ver `UseActividadesMiasParams.funcionario`. */
  funcionario?: number
  /** Filtros del calendario: Grado/Grupo, [Área] y las fechas del Período de Evaluación. */
  grupo?: number
  asignatura?: number
  fechaDesde?: string
  fechaHasta?: string
}

export async function fetchActividadesStats(
  params: UseActividadesStatsParams,
): Promise<ActividadesStatsCounts> {
  const query = new URLSearchParams()
  if (params.search) query.set("search", params.search)
  if (params.instrumento != null) query.set("instrumento", String(params.instrumento))
  if (params.grupo != null) query.set("grupo", String(params.grupo))
  if (params.asignatura != null) query.set("asignatura", String(params.asignatura))
  if (params.fechaDesde) query.set("fecha_desde", params.fechaDesde)
  if (params.fechaHasta) query.set("fecha_hasta", params.fechaHasta)
  setAlcanceQuery(query, params)
  if (params.gradoAsignaturaPares && params.gradoAsignaturaPares.length > 0) {
    query.set("grado_asignatura_pares", paresToQueryParam(params.gradoAsignaturaPares))
  }
  const qs = query.toString()
  const rows = await evalCol.getRows<ActividadesStatsRow>(
    `/planeador/actividades/stats${qs ? `?${qs}` : ""}`,
  )
  return toActividadesStatsCounts(rows[0])
}

export function useActividadesStatsQuery(params: UseActividadesStatsParams = {}) {
  const scope = usePlaneadorDocenteScope()
  const conDocente = conAlcance(params, scope)
  const queryClient = useQueryClient()
  const offline = useConnectivity().status === "offline"
  // Sin red: cualquier búsqueda, instrumento o pestaña se cuenta sobre el listado completo guardado
  // («Preparar»), con las reglas del backend (`planeador-sin-red`). Derivable = la query exacta no
  // se pide, así el banner no la cuenta como faltante.
  const { search, instrumento, ...alcance } = conDocente
  const todas = useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey: planeadorKeys.actividades.miasTodas(alcance),
    queryFn: () => fetchTodasLasActividadesMias(alcance),
    enabled: false,
  })
  const instrumentoNombre = nombreInstrumento(queryClient, instrumento)
  const derivable = offline && todas.data !== undefined && instrumentoNombre !== undefined
  const query = useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey: planeadorKeys.actividades.stats(conDocente),
    queryFn: () => fetchActividadesStats(conDocente),
    enabled: scope.consultasHabilitadas && !derivable,
    staleTime: 1000 * 30,
  })
  if (derivable && query.data === undefined && todas.data) {
    return { ...query, data: statsLocales(filtrarActividades(todas.data, { search, instrumentoNombre })), isPending: false, isError: false, error: null } as unknown as typeof query
  }
  return query
}
