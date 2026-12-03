import { ExportDialog } from "@/components/export-dialog"

import { useExportSessionOperations } from "@/features/administration/audits/api/mutations/export-session-operations"

interface ExportSessionOperationsDialogProps {
  sessionId: string
}

/** Exportar (Excel / PDF) en el menú desplegable común de todo el proyecto. */
export function ExportSessionOperationsDialog({ sessionId }: ExportSessionOperationsDialogProps) {
  const exportar = useExportSessionOperations()

  return (
    <ExportDialog
      label={"Exportar todas las operaciones"}
      description={"Exporta todas las operaciones de la sesión."}
      texto="Exportar"
      onExport={(format) => exportar.mutateAsync({ sessionId, ids: [], format })}
    />
  )
}
