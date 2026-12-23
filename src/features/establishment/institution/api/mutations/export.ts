import { api } from "@/lib/api-client"
import { AUDIT_API_PREFIX } from "@/lib/api-routes"
import { downloadReport } from "@/lib/report-client"
import { toEstablishmentsQueryFilters } from "@/features/establishment/institution/api/query/use-establishments"
import type { EstablishmentsQueryRequest } from "@/features/establishment/institution/api/types/establishment"
import type { ExportFormat, ExportResult } from "@/features/establishment/institution/api/types/export"

interface ExportEstablishmentsInput {
  filters: EstablishmentsQueryRequest["filters"]
  format: ExportFormat
}

/** Descarga el listado y deja la exportación en la Bitácora de Establecimiento (Regla 99). */
export async function exportEstablishments(input: ExportEstablishmentsInput): Promise<ExportResult> {
  // Mismos filtros normalizados que el listado (si no, el bind BIGINT[] da 400).
  const filters = toEstablishmentsQueryFilters(input.filters)
  const resultado = await downloadReport("establecimientos", { format: input.format, filters })
  if (resultado.status === "ok") {
    // El registro no debe tumbar una descarga que ya se hizo.
    await api
      .post(`${AUDIT_API_PREFIX}/bitacora/exportaciones`, {
        MODULO: "ESTABLECIMIENTO",
        FORMATO: input.format === "pdf" ? "PDF" : "EXCEL",
        FILTROS: JSON.stringify({ reporte: "establecimientos", accion: "EXPORTAR", ...filters }),
        FILAS: String(resultado.filas ?? 0),
      })
      .catch(() => undefined)
  }
  return resultado
}
