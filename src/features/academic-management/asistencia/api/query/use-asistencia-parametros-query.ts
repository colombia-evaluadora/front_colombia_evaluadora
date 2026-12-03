import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { desenvolver, queryString } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"
import type { ParametrosAsistencia } from "@/features/academic-management/asistencia/api/types/parametros"

export const RUTA_PARAMETROS = "/asistencias/parametros"

/** A.4.PAR.2: umbral del establecimiento de la sede elegida. 42501 sin PARAM_AUSENTISMO/VER. */
export function useAsistenciaParametrosQuery(sede: number | null, enabled = true) {
  return useQuery({
    queryKey: asistenciaKeys.parametros(sede ?? "none"),
    queryFn: () =>
      evalCol
        .getRows<Record<string, unknown>>(`${RUTA_PARAMETROS}${queryString({ SEDE: sede })}`)
        .then((r) => desenvolver<ParametrosAsistencia>(r[0], "datos", "No se encontraron los parámetros de asistencia.")),
    enabled: enabled && sede != null,
    retry: false,
  })
}
