import { useQuery } from "@tanstack/react-query"

import { fetchReportPdf } from "@/lib/report-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toVistaPreviaFilters } from "@/features/configuracion-reportes/api/rows"
import type { VistaPreviaRef } from "@/features/configuracion-reportes/api/types"

/**
 * `POST /reportes/documento-vista-previa` (R.1.ACC.1): el PDF con un estudiante de ejemplo, como URL de objeto.
 * Sin caché: cada apertura lo pide de nuevo; quien lo muestra revoca la URL al cerrar.
 */
export function useVistaPreviaQuery(ref: VistaPreviaRef) {
  return useQuery({
    queryKey: configuracionReportesKeys.documentos.vistaPrevia(ref),
    queryFn: async () => URL.createObjectURL(await fetchReportPdf("documento-vista-previa", { filters: toVistaPreviaFilters(ref) })),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
}
