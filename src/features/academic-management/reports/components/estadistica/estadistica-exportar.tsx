import { ExportDialog } from "@/components/export-dialog"
import { downloadReport, type ReportKey } from "@/lib/report-client"

import type { EndpointEstadistica } from "@/features/academic-management/reports/utils/estadistica-vista"

const CLAVES: Record<EndpointEstadistica, ReportKey> = {
  tabla: "informes-estadistica-tabla",
  ranking: "informes-estadistica-ranking",
  caja: "informes-estadistica-caja",
  actividades: "informes-estadistica-actividades",
  transicion: "informes-estadistica-transicion",
  dispersion: "informes-estadistica-dispersion",
  evolucion: "informes-estadistica-evolucion",
}

/** Descarga lo que se ve: los mismos filtros del POST de pantalla más la `ACCION` que exige cada reporte. */
export function EstadisticaExportar({
  endpoint,
  filtros,
  etiqueta,
}: {
  endpoint: EndpointEstadistica
  filtros: Record<string, unknown>
  etiqueta?: string
}) {
  return (
    <ExportDialog
      label="Exportar"
      description="La estadística tal como se ve"
      onExport={(format) =>
        downloadReport(CLAVES[endpoint], {
          format,
          filters: { ...filtros, ACCION: format === "excel" ? "EXPORTAR_EXCEL" : "EXPORTAR_PDF" },
          filtersLabel: etiqueta,
        })
      }
    />
  )
}
