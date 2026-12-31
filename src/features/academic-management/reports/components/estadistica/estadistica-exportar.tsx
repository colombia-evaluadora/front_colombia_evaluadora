import { ExportDialog } from "@/components/export-dialog"
import { downloadReport, type ReportKey } from "@/lib/report-client"

import type { OrigenEstadistica } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { EndpointEstadistica } from "@/features/academic-management/reports/utils/estadistica-vista"

const CLAVES: Record<EndpointEstadistica, ReportKey> = {
  tabla: "informes-estadistica-tabla",
  ranking: "informes-estadistica-ranking",
  caja: "informes-estadistica-caja",
  actividades: "informes-estadistica-actividades",
  dispersion: "informes-estadistica-dispersion",
  evolucion: "informes-estadistica-evolucion",
  transicion: "informes-estadistica-transicion",
}

const CLAVES_PLANEADOR: Partial<Record<EndpointEstadistica, ReportKey>> = {
  actividades: "planeador-estadistica-actividad",
  ranking: "planeador-estadistica-ranking",
  caja: "planeador-estadistica-caja",
}

/** Descarga lo que se ve: los mismos filtros del POST de pantalla más la `ACCION` que exige cada reporte. */
export function EstadisticaExportar({
  endpoint,
  filtros,
  etiqueta,
  origen = "informes",
}: {
  endpoint: EndpointEstadistica
  filtros: Record<string, unknown>
  etiqueta?: string
  origen?: OrigenEstadistica
}) {
  const clave = (origen === "planeador" ? CLAVES_PLANEADOR[endpoint] : undefined) ?? CLAVES[endpoint]
  return (
    <ExportDialog
      label="Exportar"
      description="La estadística tal como se ve"
      onExport={(format) =>
        downloadReport(clave, {
          format,
          filters: { ...filtros, ACCION: format === "excel" ? "EXPORTAR_EXCEL" : "EXPORTAR_PDF" },
          filtersLabel: etiqueta,
        })
      }
    />
  )
}
