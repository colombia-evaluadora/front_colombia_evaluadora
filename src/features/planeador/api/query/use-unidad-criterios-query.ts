import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { CriterioUnidad } from "@/features/planeador/api/types/unidad-tematica"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

/**
 * `GET /planeador/unidades/:id/criterios` (real, confirmado en
 * `docs/planeador/flujo-rubrica-criterios-unidad.md` del repo del SSO,
 * endpoint 5 / `fn_unidad_criterio_listar`) — la tabla de "Rúbricas" del
 * panel de unidad NO puede leer `unidad.criterios` del detalle
 * (`GET /planeador/unidades/:id`): ese endpoint no devuelve criterios en el
 * backend real, siempre viene vacío. Mismo patrón ya resuelto para
 * actividades en `use-unidad-actividades-query.ts`.
 */
interface UnidadCriterioNivelRow {
  pk: number
  orden: number
  fkTescalaValoracion: number
  valoracion: string
  indicador: string
  recomendacion?: string | null
  tarea?: string | null
  rangoMin?: number | null
  rangoMax?: number | null
}

interface UnidadCriterioRow {
  pk_tcriterio_unidad: number
  orden: number
  descripcion: string
  publico?: "S" | "N"
  codigo?: string | null
  descriptor_prom?: "S" | "N"
  niveles: UnidadCriterioNivelRow[]
  active?: boolean
  /** PK_TUSUARIO del autor como texto (CREATED_BY). */
  /** El backend marca si el autor es quien consulta. */
  es_propio?: boolean | null
  autor?: string | null
  /** QA 71: autor o no docente puro. Ausente en eval-col anteriores al fix. */
  puede_gestionar?: boolean | null
  motivo_no_gestionable?: string | null
  actividades_asociadas?: number | null
  con_resultados?: number | null
}

function toCriterioUnidad(row: UnidadCriterioRow): CriterioUnidad {
  return {
    id: row.pk_tcriterio_unidad,
    nombre: row.descripcion,
    niveles: row.niveles
      .slice()
      .sort((a, b) => a.orden - b.orden)
      .map((nivel) => ({
        nombre: nivel.valoracion,
        descripcion: nivel.indicador,
        valoracionId: nivel.fkTescalaValoracion,
        rangoMin: nivel.rangoMin ?? null,
        rangoMax: nivel.rangoMax ?? null,
      })),
    puedeGestionar: row.puede_gestionar ?? undefined,
    autor: row.autor ?? null,
    esPropio: row.es_propio ?? undefined,
    actividadesAsociadas: row.actividades_asociadas ?? undefined,
    conResultados: row.con_resultados ?? undefined,
    motivoNoGestionable: row.motivo_no_gestionable ?? null,
  }
}

export async function fetchUnidadCriterios(unidadId: number): Promise<CriterioUnidad[]> {
  const rows = await evalCol.getRows<UnidadCriterioRow>(
    `/planeador/unidades/${unidadId}/criterios`,
  )
  return rows.map(toCriterioUnidad)
}

export function useUnidadCriteriosQuery(unidadId: number | undefined) {
  return useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey:
      unidadId != null
        ? planeadorKeys.unidad.criterios(unidadId)
        : planeadorKeys.unidad.criterios("none"),
    queryFn: () => fetchUnidadCriterios(unidadId!),
    enabled: unidadId != null,
    staleTime: 1000 * 30,
  })
}
