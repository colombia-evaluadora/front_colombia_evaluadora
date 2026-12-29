import { Button } from "@/components/ui/button"
import { CaretLeftIcon, CaretRightIcon, FileDownloadOutlinedIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useExportPendientes } from "@/features/academic-management/reports/api/mutations/export-informe"

interface Props {
  mostrados: number
  total: number
  pageIndex: number
  pageCount: number
  onPageChange: (pageIndex: number) => void
  vista: "estudiantes" | "responsables"
  grupos: number[]
  periodoId: number
}

/** PEN.2/PEN.3: «Mostrando N de M», paginación del servidor y Exportar (Excel). */
export function PiePendientes({ mostrados, total, pageIndex, pageCount, onPageChange, vista, grupos, periodoId }: Props) {
  const exportar = useExportPendientes()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-8 py-3">
      <span className="text-sm text-muted-foreground">
        Mostrando {mostrados} de {total}
      </span>
      <div className="flex items-center gap-2">
        {pageCount > 1 && (
          <>
            <Button
              type="button"
              variant="outline"
              color="neutral"
              size="xs"
              disabled={pageIndex <= 0}
              onClick={() => onPageChange(pageIndex - 1)}
            >
              <CaretLeftIcon data-icon="inline-start" />
              Previo
            </Button>
            <span className="text-xs text-muted-foreground tabular-nums">
              {pageIndex + 1}/{pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              color="neutral"
              size="xs"
              disabled={pageIndex >= pageCount - 1}
              onClick={() => onPageChange(pageIndex + 1)}
            >
              Próximo
              <CaretRightIcon data-icon="inline-end" />
            </Button>
          </>
        )}
        <Button
          type="button"
          variant="outline"
          color="neutral"
          size="sm"
          disabled={total === 0 || exportar.isPending}
          onClick={() => exportar.mutate({ vista, grupos, periodoId })}
        >
          <FileDownloadOutlinedIcon data-icon="inline-start" />
          Exportar
        </Button>
        {exportar.data && exportar.data.status !== "ok" && (
          <span role="status" className="text-xs text-muted-foreground">{exportar.data.message}</span>
        )}
        {exportar.isError && (
          <span role="alert" className="text-xs text-red">{getErrorMessage(exportar.error)}</span>
        )}
      </div>
    </div>
  )
}
