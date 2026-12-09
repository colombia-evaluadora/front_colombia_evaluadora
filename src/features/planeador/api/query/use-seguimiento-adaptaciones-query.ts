import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import type {
  CorreccionAplicacion,
  CorreccionAplicacionRow,
  EvidenciaAplicacion,
  EvidenciaAplicacionRow,
  SeguimientoAdaptacionesParams,
  SeguimientoAdaptacionesResult,
  SeguimientoAdaptacionRow,
} from "@/features/planeador/api/types/seguimiento-adaptaciones"
import {
  toCorreccionAplicacion,
  toEvidenciaAplicacion,
  toSeguimientoAdaptacion,
} from "@/features/planeador/lib/seguimiento-adaptaciones"

/** `GET /planeador/actividades/:ID/adaptaciones/seguimiento`: una fila por adaptación y estudiante. */
export async function fetchSeguimientoAdaptaciones(
  params: SeguimientoAdaptacionesParams,
): Promise<SeguimientoAdaptacionesResult> {
  const query = new URLSearchParams({ size: String(params.size), offset: String(params.offset) })
  if (params.buscar?.trim()) query.set("search", params.buscar.trim())
  if (params.ordenPor) {
    query.set("orden_por", params.ordenPor)
    query.set("orden_asc", String(params.ordenAsc ?? true))
  }
  const rows = await evalCol.getRows<SeguimientoAdaptacionRow>(
    `/planeador/actividades/${params.actividadId}/adaptaciones/seguimiento?${query}`,
  )
  return { rows: rows.map(toSeguimientoAdaptacion), totalCount: rows[0]?.total_count ?? 0 }
}

export function useSeguimientoAdaptacionesQuery(params: SeguimientoAdaptacionesParams | null) {
  return useQuery({
    queryKey: params
      ? planeadorKeys.actividad.seguimientoAdaptacionesLista(params.actividadId, {
          buscar: params.buscar ?? "",
          size: params.size,
          offset: params.offset,
          ordenPor: params.ordenPor ?? "",
          ordenAsc: params.ordenAsc ?? true,
        })
      : planeadorKeys.actividad.seguimientoAdaptacionesLista("none", null),
    queryFn: () => fetchSeguimientoAdaptaciones(params!),
    enabled: params !== null,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 10,
  })
}

/** `GET /planeador/actividades/adaptaciones-estudiante/:ID/evidencias`: las del resultado del estudiante. */
async function fetchEvidenciasAplicacion(pk: number): Promise<EvidenciaAplicacion[]> {
  const rows = await evalCol.getRows<EvidenciaAplicacionRow>(
    `/planeador/actividades/adaptaciones-estudiante/${pk}/evidencias`,
  )
  return rows.map(toEvidenciaAplicacion)
}

export function useEvidenciasAplicacionQuery(actividadId: number, pk: number) {
  return useQuery({
    queryKey: planeadorKeys.actividad.evidenciasAplicacion(actividadId, pk),
    queryFn: () => fetchEvidenciasAplicacion(pk),
    staleTime: 0,
  })
}

/** `GET /planeador/actividades/adaptaciones-estudiante/:ID/historial`. */
async function fetchHistorialAplicacion(pk: number): Promise<CorreccionAplicacion[]> {
  const rows = await evalCol.getRows<CorreccionAplicacionRow>(
    `/planeador/actividades/adaptaciones-estudiante/${pk}/historial`,
  )
  return rows.map(toCorreccionAplicacion)
}

export function useHistorialAplicacionQuery(actividadId: number, pk: number | undefined, enabled = true) {
  return useQuery({
    queryKey: planeadorKeys.actividad.historialAplicacion(actividadId, pk ?? "none"),
    queryFn: () => fetchHistorialAplicacion(pk!),
    enabled: enabled && pk !== undefined,
    staleTime: 0,
  })
}
