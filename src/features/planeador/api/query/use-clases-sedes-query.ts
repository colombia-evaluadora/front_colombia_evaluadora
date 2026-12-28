import { useQueries } from "@tanstack/react-query"

import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"
import { fetchAsistenciaCalendario } from "@/features/academic-management/asistencia/api/query/use-asistencia-calendario-query"
import type {
  AsistenciaCalendarioParams,
  SesionCalendario,
} from "@/features/academic-management/asistencia/api/types/asistencia"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

// Función estable: así `useQueries` no recalcula el resultado en cada render.
function juntar(results: { data?: SesionCalendario[] }[]) {
  return results.flatMap((r) => r.data ?? [])
}

/** Clases de varias sedes y meses, cada una con su sede (la planilla de asistencia la exige). */
export function useClasesSedesQuery(
  base: Omit<AsistenciaCalendarioParams, "SEDE" | "ANIO" | "MES">,
  sedes: number[],
  meses: { anio: number; mes: number }[],
) {
  return useQueries({
    queries: sedes.flatMap((sede) =>
      meses.map(({ anio, mes }) => {
        const params = { ...base, SEDE: sede, ANIO: anio, MES: mes }
        return {
          meta: offlineMeta(TTL_OFFLINE.grupo),
          queryKey: asistenciaKeys.calendario(params),
          queryFn: () => fetchAsistenciaCalendario(params),
          select: (filas: SesionCalendario[]) => filas.map((fila) => ({ ...fila, fk_tsede: sede })),
        }
      }),
    ),
    combine: juntar,
  })
}
