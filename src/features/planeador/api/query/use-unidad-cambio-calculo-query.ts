import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

/** Fila de `GET /planeador/unidades/:id/cambio-calculo` (`fn_unidad_cambio_calculo_previa`). */
interface CambioCalculoRow {
  calculo_actual: string | null
  calculo_nuevo: string | null
  modo_actual: string | null
  modo_nuevo: string | null
  actividades_a_recalcular: number | null
  normaliza_100: boolean | null
  colaboradores: unknown
  mensaje: string | null
  mensaje_ajuste: string | null
  alerta_normalizacion: string | null
}

export interface UnidadCambioCalculo {
  calculoActual: string
  calculoNuevo: string
  modoActual: string
  modoNuevo: string
  actividadesARecalcular: number
  normaliza100: boolean
  /** Colaboradores afectados tal como los entrega el backend (jsonb); la fase de la ficha los pinta. */
  colaboradores: unknown
  mensaje: string
  mensajeAjuste: string | null
  alertaNormalizacion: string | null
}

/**
 * Vista previa del cambio de forma de cálculo (modal bloqueante «Confirmar cambio»). Sin caché: es la foto
 * de las actividades vinculadas ahora. Se apaga sin unidad o sin el cálculo destino elegido.
 */
export function useUnidadCambioCalculoQuery(unidadId: number | undefined, calculoId: number | undefined) {
  return useQuery({
    queryKey: planeadorKeys.unidad.cambioCalculo(unidadId ?? "none", calculoId ?? "none"),
    queryFn: async (): Promise<UnidadCambioCalculo> => {
      const [row] = await evalCol.getRows<CambioCalculoRow>(
        `/planeador/unidades/${unidadId}/cambio-calculo?CALCULO=${calculoId}`,
      )
      return {
        calculoActual: row?.calculo_actual ?? "",
        calculoNuevo: row?.calculo_nuevo ?? "",
        modoActual: row?.modo_actual ?? "",
        modoNuevo: row?.modo_nuevo ?? "",
        actividadesARecalcular: Number(row?.actividades_a_recalcular ?? 0),
        normaliza100: row?.normaliza_100 ?? false,
        colaboradores: row?.colaboradores ?? null,
        mensaje: row?.mensaje ?? "",
        mensajeAjuste: row?.mensaje_ajuste ?? null,
        alertaNormalizacion: row?.alerta_normalizacion ?? null,
      }
    },
    enabled: unidadId !== undefined && calculoId !== undefined,
    staleTime: 0,
  })
}
