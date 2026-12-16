import { useMutation, useQueryClient } from "@tanstack/react-query"

import { downloadReport } from "@/lib/report-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toGenerarFilters } from "@/features/configuracion-reportes/api/rows-plantillas"
import type { GenerarDocumentoVars } from "@/features/configuracion-reportes/api/types-plantillas"

/** `POST /reportes/documento-creado` (R.2.CRE.5 y 6): registra la generación y descarga el PDF. */
export async function generarDocumentoCreado(vars: GenerarDocumentoVars) {
  const r = await downloadReport("documento-creado", { format: "pdf", filters: toGenerarFilters(vars), omitirVacio: true })
  if (r.status !== "ok") throw new Error(r.message)
  if (r.filas === 0) throw new Error("No se generó el documento: el registro no tiene datos.")
}

export function useGenerarDocumentoCreado() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: generarDocumentoCreado,
    // Un documento ya generado deja de poder eliminarse en Plantillas base.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.plantillas.all }),
  })
}
