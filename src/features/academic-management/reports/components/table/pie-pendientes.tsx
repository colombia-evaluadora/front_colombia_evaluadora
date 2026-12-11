import { Button } from "@/components/ui/button"
import { CaretLeftIcon, CaretRightIcon, FileDownloadOutlinedIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const SIN_EXPORTACION = "La exportación de evaluaciones pendientes aún no está disponible."

interface Props {
  mostrados: number
  total: number
  pageIndex: number
  pageCount: number
  onPageChange: (pageIndex: number) => void
}

/** PEN.2/PEN.3: «Mostrando N de M», paginación del servidor y Exportar (sin endpoint, deshabilitado). */
export function PiePendientes({ mostrados, total, pageIndex, pageCount, onPageChange }: Props) {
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
        <Tooltip>
          <TooltipTrigger render={<span className="inline-flex" />}>
            <Button type="button" variant="outline" color="neutral" size="sm" disabled>
              <FileDownloadOutlinedIcon data-icon="inline-start" />
              Exportar
            </Button>
          </TooltipTrigger>
          <TooltipContent>{SIN_EXPORTACION}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}
