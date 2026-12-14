import { useMutation } from "@tanstack/react-query"

import { downloadReport } from "@/lib/report-client"
import type { ExportFormat, ExportResult } from "@/features/establishment/institution/api/types/export"

import { toFiltrosBackend } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-lista-query"
import type {
  OpcionesSeguimiento,
  SeguimientoFiltros,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"
import { etiquetaFiltros } from "@/features/academic-management/seguimiento-ensenanza/lib/etiqueta-filtros"

interface ExportarSeguimientoInput {
  filtros: SeguimientoFiltros
  format: ExportFormat
  /** Para escribir los nombres en el membrete; sin `filtersLabel` el servicio lista los filtros crudos. */
  opciones: OpcionesSeguimiento
}

/** `POST /reportes/seguimiento-ensenanza`: los filtros del GET bajo `BODY.FILTERS`, más la acción. */
export function exportarSeguimiento({ filtros, format, opciones }: ExportarSeguimientoInput): Promise<ExportResult> {
  return downloadReport("seguimiento-ensenanza", {
    format,
    filtersLabel: etiquetaFiltros(filtros, opciones),
    filters: { ...toFiltrosBackend(filtros), ACCION: format === "pdf" ? "EXPORTAR_PDF" : "EXPORTAR_EXCEL" },
  })
}

export function useExportarSeguimiento() {
  return useMutation({ mutationFn: exportarSeguimiento })
}
