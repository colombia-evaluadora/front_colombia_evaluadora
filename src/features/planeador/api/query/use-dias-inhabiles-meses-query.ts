import { useQueries } from "@tanstack/react-query"

import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"
import {
  fetchDiasInhabiles,
  type DiaInhabil,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import { inhabilesEnTodas } from "@/features/planeador/lib/calendario-clases"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

/** Días inhábiles de las sedes en varios meses (solo los comunes a todas); cada mes comparte caché con `useAsistenciaDiasInhabilesQuery`. */
export function useDiasInhabilesSedesQuery(sedes: number[], meses: { anio: number; mes: number }[]) {
  return useQueries({
    queries: sedes.flatMap((sede) =>
      meses.map(({ anio, mes }) => {
        const params = { SEDE: sede, ANIO: anio, MES: mes }
        return {
          meta: offlineMeta(TTL_OFFLINE.grupo),
          queryKey: asistenciaKeys.diasInhabiles(params),
          queryFn: () => fetchDiasInhabiles(params),
          staleTime: 5 * 60_000,
        }
      }),
    ),
    combine: (results: { data?: DiaInhabil[] }[]) =>
      inhabilesEnTodas(
        sedes.map((_, i) => results.slice(i * meses.length, (i + 1) * meses.length).flatMap((r) => r.data ?? [])),
      ),
  })
}
