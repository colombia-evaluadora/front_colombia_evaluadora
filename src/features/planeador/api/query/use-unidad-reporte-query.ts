import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

/**
 * `GET /planeador/unidades/:id/reporte` (`fn_unidad_reporte`): un JSONB con lo que se imprime. Su forma la
 * fija el backend; la vista previa de impresión (fase 3) lo tipa y pinta. Se pide solo al abrir la vista.
 */
export type UnidadReporte = Record<string, unknown>

export function useUnidadReporteQuery(unidadId: number | undefined, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: planeadorKeys.unidad.reporte(unidadId ?? "none"),
    queryFn: async (): Promise<UnidadReporte | null> => {
      const [row] = await evalCol.getRows<Record<string, unknown>>(`/planeador/unidades/${unidadId}/reporte`)
      if (!row) return null
      // El motor envuelve el JSONB en `{ fn_unidad_reporte: {...} }`; se desenvuelve si viene así.
      const envuelto = row.reporte ?? row.fn_unidad_reporte
      return (envuelto && typeof envuelto === "object" ? envuelto : row) as UnidadReporte
    },
    enabled: enabled && unidadId !== undefined,
    staleTime: 0,
  })
}
