import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { desenvolver, queryString } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { reintegracionKeys } from "@/features/gestion-estudiantil/reintegracion/api/query-keys"
import { BASE_REINTEGRACION } from "@/features/gestion-estudiantil/reintegracion/api/query/use-casos-query"
import type {
  PlazoRemisiones,
  RemisionExternaDetalle,
  RemisionRow,
} from "@/features/gestion-estudiantil/reintegracion/api/types"

export const BASE_COMUN = "/gestion-estudiantil"

export const fetchRemisionesCaso = (casoId: number | undefined) =>
  evalCol.getRows<RemisionRow>(`${BASE_REINTEGRACION}/casos/${casoId}/remisiones`)

/** `GET /casos/:ID/remisiones` (§10.4): `puede_gestionar` es el mismo para todas las filas del caso. */
export function useRemisionesQuery(casoId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: reintegracionKeys.remisiones(casoId ?? "none"),
    queryFn: () => fetchRemisionesCaso(casoId),
    enabled: enabled && casoId != null,
    retry: false,
  })
}

export const fetchRemisionExterna = (remisionId: number) =>
  evalCol
    .getRows<Record<string, unknown>>(`${BASE_COMUN}/remisiones-externas/${remisionId}`)
    .then((r) => desenvolver<RemisionExternaDetalle>(r[0], "datos", "No se encontró la remisión."))

/** `GET /remisiones-externas/:ID` (común, V669) → columna `datos`. */
export function useRemisionExternaQuery(remisionId: number | undefined) {
  return useQuery({
    queryKey: reintegracionKeys.remisionExterna(remisionId ?? "none"),
    queryFn: () => fetchRemisionExterna(remisionId as number),
    enabled: remisionId != null,
    retry: false,
  })
}

export const fetchPlazoRemisiones = (establecimiento: number | null) =>
  evalCol
    .getRows<PlazoRemisiones>(
      `${BASE_COMUN}/configuracion-remisiones/plazo${queryString({ ESTABLECIMIENTO: establecimiento })}`,
    )
    .then((r) => r[0] ?? null)

/** `GET /configuracion-remisiones/plazo` (común, V669): plazo de seguimiento en días hábiles. */
export function usePlazoRemisionesQuery(establecimiento: number | null) {
  return useQuery({
    queryKey: reintegracionKeys.plazo(establecimiento ?? "none"),
    queryFn: () => fetchPlazoRemisiones(establecimiento),
    enabled: establecimiento != null,
    retry: false,
    staleTime: 60_000,
  })
}
