import { useQueries } from "@tanstack/react-query"

import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"
import {
  fetchDiasInhabiles,
  type DiaInhabil,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

// Función estable: así `useQueries` no recalcula el resultado en cada render.
function juntarDias(results: { data?: DiaInhabil[] }[]) {
  return results.flatMap((r) => r.data ?? [])
}

/** Días inhábiles de la sede en varios meses; cada mes comparte caché con `useAsistenciaDiasInhabilesQuery`. */
export function useDiasInhabilesMesesQuery(sede: number | undefined, meses: { anio: number; mes: number }[]) {
  return useQueries({
    queries: (sede == null ? [] : meses).map(({ anio, mes }) => {
      const params = { SEDE: sede!, ANIO: anio, MES: mes }
      return {
        meta: offlineMeta(TTL_OFFLINE.grupo),
        queryKey: asistenciaKeys.diasInhabiles(params),
        queryFn: () => fetchDiasInhabiles(params),
        staleTime: 5 * 60_000,
      }
    }),
    combine: juntarDias,
  })
}
