import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import { toModelo, toModelosQuery, type ModeloRow } from "@/features/configuracion-reportes/api/rows-plantillas"
import type { ModelosParams } from "@/features/configuracion-reportes/api/types-plantillas"

export const MODELOS_URL = `${BASE_CONFIGURACION_REPORTES}/modelos-graficos`

/** `GET /configuracion-reportes/modelos-graficos` (R.2.MOD.1): los modelos por documento, el predeterminado primero. */
export function useModelosGraficosQuery(params: ModelosParams, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.modelosGraficos.lista(params),
    queryFn: () =>
      evalCol
        .getRows<ModeloRow>(`${MODELOS_URL}?${toModelosQuery(params)}`)
        .then((rows) => toPaginated(rows, { pageSize: params.pageSize, map: toModelo })),
    placeholderData: (prev) => prev,
    enabled,
  })
}
