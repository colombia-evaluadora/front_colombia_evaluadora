import { ExportDialog } from "@/components/export-dialog"

import { useExportSessionOperations } from "@/features/administration/audits/api/mutations/export-session-operations"

interface ExportSelectedSessionOperationsDialogProps {
  sessionId: string
  selectedIds: string[]
  resetSelection: () => void
}

/** Exportar (Excel / PDF) en el menú desplegable común de todo el proyecto. */
export function ExportSelectedSessionOperationsDialog({ sessionId, selectedIds, resetSelection }: ExportSelectedSessionOperationsDialogProps) {
  const exportar = useExportSessionOperations()

  return (
    <ExportDialog
      label={`Exportar ${selectedIds.length} seleccionadas`}
      description={`Exporta ${selectedIds.length} operación(es) seleccionada(s).`}
      count={selectedIds.length}
      onExported={resetSelection}
      onExport={(format) => exportar.mutateAsync({ sessionId, ids: selectedIds, format })}
    />
  )
}
