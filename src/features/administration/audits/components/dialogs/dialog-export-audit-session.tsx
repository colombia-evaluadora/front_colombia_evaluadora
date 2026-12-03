import { ExportDialog } from "@/components/export-dialog"

import { useExportAudits } from "@/features/administration/audits/api/mutations/export-audits"
import type { AuditsQueryRequest } from "@/features/administration/audits/api/types/audit"

interface ExportAuditSessionDialogProps {
  filters: AuditsQueryRequest["filters"]
}

/** Exportar (Excel / PDF) en el menú desplegable común de todo el proyecto. */
export function ExportAuditSessionDialog({ filters }: ExportAuditSessionDialogProps) {
  const exportar = useExportAudits()

  return (
    <ExportDialog
      label={"Exportar sesiones filtradas"}
      description={"Exporta todas las sesiones que coinciden con los filtros activos."}
      texto="Exportar"
      onExport={(format) => exportar.mutateAsync({ filters, format })}
    />
  )
}
