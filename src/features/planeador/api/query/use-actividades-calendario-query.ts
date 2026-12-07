import { useQuery, useQueryClient } from "@tanstack/react-query"

import { fetchTodasLasActividadesMias } from "@/features/planeador/api/query/use-actividades-mias-query"
import { calendarioLocal, filtrarActividades, nombreInstrumento } from "@/features/planeador/lib/planeador-sin-red"
import { useConnectivity } from "@/lib/offline/use-connectivity"

import { evalCol } from "@/lib/eval-col-client"
import { estadoDerivadoToStatus } from "@/features/planeador/lib/estado-derivado"
import type { ActividadStatus } from "@/features/planeador/api/types/actividad"
import {
  paresToQueryParam,
  type ActividadTabPair,
} from "@/features/planeador/api/query/use-actividades-tabs-query"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { toDocenteDueno, type DocenteDuenoRow } from "@/features/planeador/lib/docente-dueno"
import {
  conAlcance,
  setAlcanceQuery,
  usePlaneadorDocenteScope,
  type PlaneadorAlcanceParams,
} from "@/features/planeador/hooks/use-planeador-docente-scope"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

/**
 * `GET /planeador/actividades/calendario` (V251, ver colección Postman
 * `planeador-pantalla-principal`) — reemplaza el hack de traer TODAS las
 * actividades con `size=500` y filtrar el mes en el cliente: este endpoint no pagina, filtra por
 * SOLAPAMIENTO entre `[fecha_inicio, fecha_cierre]` de la actividad y el
 * rango `[fecha_desde, fecha_hasta]` pedido (una actividad que empezó en el
 * mes anterior pero sigue abierta SÍ aparece), y ya trae `fecha` como día de
 * anclaje resuelto para agrupar la grilla. `fecha_desde`/`fecha_hasta` son
 * obligatorios.
 *
 * OJO con los nombres de query param: el binder del query-service solo hace
 * `toUpperCase()`, no convierte camelCase a snake_case — `fechaDesde` liga a
 * `QUERY.FECHADESDE` (no declarado) y el filtro se ignora en silencio. Acá
 * van en snake_case exacto (`fecha_desde`/`fecha_hasta`).
 */
export interface ActividadCalendarioRow extends DocenteDuenoRow {
  fecha: string
  fecha_inicio: string
  fecha_cierre: string
  pk_tactividad: number
  titulo: string
  grupo: string | null
  asignatura: string | null
  area: string | null
  estado: string
  /** Confirmado real (colección Postman `planeador-delta-cambios`, punto
   *  3.2) — reemplaza al `pk_tactividad` que la celda del calendario
   *  mostraba antes por error donde debía ir el grado+grupo (`"34 | MATEMA…"`
   *  en vez de `"601 | MATEMA…"`). Ver el comentario de `Actividad.gradoGrupo`. */
  grado_grupo: string | null
  fk_treferente_curricular?: number | null
  rotulo_ejecucion?: string | null
  nivel?: string | null
}

export interface ActividadCalendario {
  fecha: string
  fechaInicio: string
  fechaCierre: string
  id: number
  /** Título de la actividad — lo que se lista en la celda del mes (antes se
   *  mostraba `asignatura`/`area` ahí por error: la celda repetía la
   *  asignatura, nunca decía QUÉ actividad era). */
  titulo: string
  status: ActividadStatus
  /** Ver `ActividadCalendarioRow.grado_grupo` — `undefined` solo si el
   *  backend real todavía no lo manda para esta fila. */
  gradoGrupo?: string
  /** Referente curricular de la actividad, su rótulo de ejecución y su nivel de enseñanza. */
  referenteId?: number
  rotulo?: string
  nivel?: string
  asignatura?: string
  area?: string
  /** Docente dueño (ver `Actividad.docenteId`/`docenteNombre`/`esPropia`). */
  docenteId?: number
  docenteNombre?: string
  esPropia?: boolean
}

// Vienen como datetime ISO completo ("2026-09-01T00:00:00.000Z"),
// confirmado contra el backend real (ver `use-actividades-mias-query.ts`) —
// no como `yyyy-MM-dd` plano, aunque así lo mostraba, de forma solo
// ilustrativa, el ejemplo de la colección Postman.
function toDateOnly(value: string): string {
  return value.slice(0, 10)
}

export function toActividadCalendario(row: ActividadCalendarioRow): ActividadCalendario {
  return {
    fecha: toDateOnly(row.fecha),
    fechaInicio: toDateOnly(row.fecha_inicio),
    fechaCierre: toDateOnly(row.fecha_cierre),
    id: row.pk_tactividad,
    titulo: row.titulo,
    status: estadoDerivadoToStatus(row.estado),
    gradoGrupo: row.grado_grupo ?? undefined,
    referenteId: row.fk_treferente_curricular ?? undefined,
    rotulo: row.rotulo_ejecucion ?? undefined,
    nivel: row.nivel ?? undefined,
    asignatura: row.asignatura ?? undefined,
    area: row.area ?? undefined,
    ...toDocenteDueno(row),
  }
}

export interface UseActividadesCalendarioParams extends PlaneadorAlcanceParams {
  fechaDesde: string
  fechaHasta: string
  asignatura?: number
  grupo?: number
  unidad?: number
  /** Mismos filtros del buscador que el rail (`/actividades/mias`), para que
   *  la grilla muestre lo mismo que la lista: texto libre, estado derivado
   *  (`PENDIENTE_POR_EVALUAR`…, CSV) e instrumento (`pk_lista_valor`). */
  search?: string
  estados?: string
  instrumento?: number
  /** Pestaña de Rótulo de Ejecución activa (ver `use-actividades-mias-query.ts`)
   *  — sin esto la grilla mezclaba actividades de todos los rótulos del
   *  docente en el mismo mes. */
  gradoAsignaturaPares?: ActividadTabPair[]
  /** Ver `UseActividadesMiasParams.funcionario`. */
  funcionario?: number
}

export async function fetchActividadesCalendario(
  params: UseActividadesCalendarioParams,
): Promise<ActividadCalendario[]> {
  const query = new URLSearchParams({
    fecha_desde: params.fechaDesde,
    fecha_hasta: params.fechaHasta,
  })
  if (params.asignatura != null) query.set("asignatura", String(params.asignatura))
  if (params.grupo != null) query.set("grupo", String(params.grupo))
  if (params.unidad != null) query.set("unidad", String(params.unidad))
  if (params.search) query.set("search", params.search)
  if (params.estados) query.set("estados", params.estados)
  if (params.instrumento != null) query.set("instrumento", String(params.instrumento))
  setAlcanceQuery(query, params)
  if (params.gradoAsignaturaPares && params.gradoAsignaturaPares.length > 0) {
    query.set("grado_asignatura_pares", paresToQueryParam(params.gradoAsignaturaPares))
  }

  const rows = await evalCol.getRows<ActividadCalendarioRow>(
    `/planeador/actividades/calendario?${query}`,
  )
  return rows.map(toActividadCalendario)
}

export function useActividadesCalendarioQuery(params: UseActividadesCalendarioParams) {
  const scope = usePlaneadorDocenteScope()
  const conDocente = conAlcance(params, scope)
  const queryClient = useQueryClient()
  const offline = useConnectivity().status === "offline"
  // Sin red: cualquier búsqueda, estado, instrumento, mes o pestaña sale del listado completo
  // guardado («Preparar»), filtrado en el equipo con las reglas del backend (`planeador-sin-red`).
  const { fechaDesde, fechaHasta, search, estados, instrumento, ...alcance } = conDocente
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
    queryKey: planeadorKeys.actividades.calendario(conDocente),
    queryFn: () => fetchActividadesCalendario(conDocente),
    // Derivable sin red: la query exacta no se pide (el banner no la cuenta como faltante).
    enabled: scope.consultasHabilitadas && !derivable,
    // SIN `placeholderData`, a propósito: la grilla mensual mapea estas
    // actividades por día-DE-MES (`date.getDate()`, ver
    // `planeador-page.tsx`), sin el mes en la clave. Si al cambiar de mes se
    // siguiera mostrando la respuesta del mes ANTERIOR mientras el fetch
    // nuevo está en vuelo, esas actividades aparecerían bajo los números de
    // día del mes NUEVO como si fueran de ese mes — el bug reportado de
    // "actividades que no son del mes en donde estoy". Mejor un parpadeo a
    // vacío que un mes mostrando datos de otro.
    staleTime: 1000 * 30,
  })
  if (derivable && query.data === undefined && todas.data) {
    return { ...query, data: calendarioLocal(filtrarActividades(todas.data, { search, estados, instrumentoNombre }), fechaDesde, fechaHasta), isPending: false, isError: false, error: null } as unknown as typeof query
  }
  return query
}
