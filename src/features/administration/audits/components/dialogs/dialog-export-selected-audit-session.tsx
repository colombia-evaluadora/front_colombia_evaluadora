import { ExportDialog } from "@/components/export-dialog"

import { useExportSelectedAudits } from "@/features/administration/audits/api/mutations/export-selected-audits"

interface ExportSelectedAuditSessionDialogProps {
  selectedIds: string[]
  resetSelection: () => void
}

/** Exportar (Excel / PDF) en el menú desplegable común de todo el proyecto. */
export function ExportSelectedAuditSessionDialog({ selectedIds, resetSelection }: ExportSelectedAuditSessionDialogProps) {
  const exportar = useExportSelectedAudits()

  return (
    <ExportDialog
      label={`Exportar ${selectedIds.length} seleccionadas`}
      description={`Exporta ${selectedIds.length} sesión(es) seleccionada(s).`}
      count={selectedIds.length}
      onExported={resetSelection}
      onExport={(format) => exportar.mutateAsync({ ids: selectedIds, format })}
    />
  )
}
