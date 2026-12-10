import { ExportDialog } from "@/components/export-dialog"
import { exportMatricula } from "@/features/coverage/matricula/api/mutations/export-matricula"
import type { MatriculaQueryRequest } from "@/features/coverage/matricula/api/types/matricula"

interface ExportMatriculaDialogProps {
  filters: MatriculaQueryRequest["filters"]
  /** Columnas visibles, ya en claves del reporte (`MATRICULA_EXPORT_COLUMN_KEYS`). */
  columns: string[]
}

/**
 * LIS.4/LIS.5: menú Excel / PDF sin diálogo intermedio; exporta con los filtros aplicados. Usa el
 * `ExportDialog` común, que en celular se dibuja dentro del ⋮ «Más acciones» (`AccionesSecundarias`).
 */
export function ExportMatriculaDialog({ filters, columns }: ExportMatriculaDialogProps) {
  return (
    <ExportDialog
      label="Exportar estudiantes"
      description="Exporta los estudiantes que coinciden con los filtros aplicados, con las columnas visibles."
      texto="Exportar"
      onExport={(format) => exportMatricula({ filters, columns, format })}
    />
  )
}
