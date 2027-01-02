import type { ExportFormat, ExportResult } from "@/features/establishment/institution/api/types/export"
import { downloadReport } from "@/lib/report-client"

import { toIngresosFilters } from "@/features/administration/ingresos/api/query/use-ingresos-query"
import type { IngresosFiltros } from "@/features/administration/ingresos/api/types/ingreso"

export const exportarIngresos = (format: ExportFormat, filters: IngresosFiltros, alcance: string): Promise<ExportResult> =>
  downloadReport("ingresos", { format, filters: toIngresosFilters(filters), filtersLabel: alcance })
