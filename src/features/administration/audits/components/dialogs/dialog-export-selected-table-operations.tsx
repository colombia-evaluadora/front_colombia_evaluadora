import { ExportDialog } from "@/components/export-dialog"

import { useExportSelectedTableOperations } from "@/features/administration/audits/api/mutations/export-selected-table-operations"

interface ExportSelectedTableOperationsDialogProps {
  tableSlug: string
  selectedIds: string[]
  resetSelection: () => void
}

/** Exportar (Excel / PDF) en el menú desplegable común de todo el proyecto. */
export function ExportSelectedTableOperationsDialog({ tableSlug, selectedIds, resetSelection }: ExportSelectedTableOperationsDialogProps) {
  const exportar = useExportSelectedTableOperations()

  return (
    <ExportDialog
      label={`Exportar ${selectedIds.length} seleccionadas`}
      description={`Exporta ${selectedIds.length} operación(es) seleccionada(s).`}
      count={selectedIds.length}
      onExported={resetSelection}
      onExport={(format) => exportar.mutateAsync({ tableSlug, ids: selectedIds, format })}
    />
  )
}
