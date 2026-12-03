import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { desenvolver } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { prevencionKeys } from "@/features/gestion-estudiantil/prevencion/api/query-keys"
import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import type { AlternativaValoracion } from "@/features/gestion-estudiantil/prevencion/api/types"

/** `GET /valoraciones/:ID/alternativa` → columna `datos`. El listado no trae banderas: se consulta por valoración. */
export function useAlternativaQuery(valoracionId: number | undefined) {
  return useQuery({
    queryKey: prevencionKeys.alternativa(valoracionId ?? "none"),
    queryFn: () =>
      evalCol
        .getRows<Record<string, unknown>>(`${BASE_PREVENCION}/valoraciones/${valoracionId}/alternativa`)
        .then((r) => desenvolver<AlternativaValoracion>(r[0], "datos", "No se encontró la alternativa de la valoración.")),
    enabled: valoracionId != null,
  })
}
