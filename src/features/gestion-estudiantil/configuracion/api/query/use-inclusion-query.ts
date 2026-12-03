import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { desenvolver, queryString } from "@/features/gestion-estudiantil/commons/api/jsonb"
import type { ParametrosInclusion, ParametrosInclusionTerritorial } from "@/features/gestion-estudiantil/configuracion/api/inclusion-types"
import { configuracionKeys } from "@/features/gestion-estudiantil/configuracion/api/query-keys"

export const RUTA_INCLUSION = "/gestion-estudiantil/configuracion/parametros-inclusion"

/** `GET /parametros-inclusion` (V740.5): 42501 sin PARAM_INCLUSION/VER; el error del back llega tal cual. */
export function useInclusionQuery(establecimiento: number | null) {
  return useQuery({
    queryKey: configuracionKeys.inclusion(establecimiento ?? "none"),
    queryFn: () =>
      evalCol
        .getRows<Record<string, unknown>>(`${RUTA_INCLUSION}${queryString({ ESTABLECIMIENTO: establecimiento })}`)
        .then((r) => desenvolver<ParametrosInclusion>(r[0], "datos", "No se encontraron los parámetros de inclusión.")),
    enabled: establecimiento != null,
    retry: false,
  })
}

/** `GET /parametros-inclusion/territorial`: 42501 sin PARAM_INCLUSION_TERR/VER. */
export function useInclusionTerritorialQuery() {
  return useQuery({
    queryKey: configuracionKeys.inclusionTerritorial,
    queryFn: () =>
      evalCol
        .getRows<Record<string, unknown>>(`${RUTA_INCLUSION}/territorial`)
        .then((r) => desenvolver<ParametrosInclusionTerritorial>(r[0], "datos", "No se encontraron los valores predeterminados.")),
    retry: false,
  })
}
