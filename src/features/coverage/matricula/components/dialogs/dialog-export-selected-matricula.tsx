import { ExportDialog } from "@/components/export-dialog"
import { exportSelectedMatricula } from "@/features/coverage/matricula/api/mutations/export-selected-matricula"

interface ExportSelectedMatriculaDialogProps {
  selectedIds: string[]
  columns: string[]
  resetSelection: () => void
}

export function ExportSelectedMatriculaDialog({
  selectedIds,
  columns,
  resetSelection,
}: ExportSelectedMatriculaDialogProps) {
  return (
    <ExportDialog
      label={`Exportar ${selectedIds.length} estudiantes seleccionados`}
      description={`Elige un formato para exportar ${selectedIds.length} estudiante(s) seleccionado(s).`}
      onExport={(format) => exportSelectedMatricula({ ids: selectedIds, columns, format })}
      count={selectedIds.length}
      onExported={resetSelection}
    />
  )
}
