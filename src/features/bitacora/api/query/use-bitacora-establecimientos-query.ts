import { useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { unwrapRows, type RowsEnvelope } from "@/lib/response-envelope"

import { bitacoraKeys } from "@/features/bitacora/api/query-keys"

interface EstablecimientoRow {
  fk_testablecimiento: number
  establecimiento_nombre: string
}

export interface BitacoraEstablecimiento {
  id: number
  nombre: string
}

/** Establecimientos a los que el usuario tiene acceso en la Bitácora (sin mock: lista vacía). */
export async function fetchEstablecimientos(): Promise<BitacoraEstablecimiento[]> {
  if (env.ENABLE_API_MOCKING) return []
  // Postgres (eval-col, V899.1), no la instancia de ClickHouse de la Bitácora.
  const response = await api.get<RowsEnvelope<EstablecimientoRow>>(`/eval-col/bitacora/opciones/establecimientos`)
  return unwrapRows(response).map((r) => ({ id: r.fk_testablecimiento, nombre: r.establecimiento_nombre }))
}

/** Solo lo usa quien no es Superadministrador: su establecimiento queda fijo en el filtro. */
export function useBitacoraEstablecimientosQuery(enabled: boolean) {
  return useQuery({
    queryKey: bitacoraKeys.establecimientos(),
    queryFn: fetchEstablecimientos,
    staleTime: 5 * 60_000,
    enabled,
  })
}
