import { ExportDialog } from "@/components/export-dialog"

import { useExportTableOperations } from "@/features/administration/audits/api/mutations/export-table-operations"
import type { TableOperationsQueryRequest } from "@/features/administration/audits/api/types/audit-table"

interface ExportTableOperationsDialogProps {
  tableSlug: string
  filters: TableOperationsQueryRequest["filters"]
}

/** Exportar (Excel / PDF) en el menú desplegable común de todo el proyecto. */
export function ExportTableOperationsDialog({ tableSlug, filters }: ExportTableOperationsDialogProps) {
  const exportar = useExportTableOperations()

  return (
    <ExportDialog
      label={"Exportar operaciones filtradas"}
      description={"Exporta todas las operaciones que coinciden con los filtros activos."}
      texto="Exportar"
      onExport={(format) => exportar.mutateAsync({ tableSlug, filters, format })}
    />
  )
}
