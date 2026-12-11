import type { ReactNode } from "react"
import { useMutation } from "@tanstack/react-query"

import { FileDownloadOutlinedIcon, FilePdfIcon, FileXlsIcon, SpinnerIcon } from "@/components/ui/icons"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useNotify } from "@/components/notice/notice-context"
import { useEnMenuAcciones } from "@/components/layout/acciones-secundarias"
import { getErrorMessage } from "@/lib/api-client"
import type { ExportFormat, ExportResult } from "@/features/establishment/institution/api/types/export"

interface ExportDialogProps {
  /** Tooltip y aria-label del botón. */
  label: string
  /**
   * Qué se exporta («las actividades con los filtros aplicados»). Ya no hay diálogo intermedio: se conserva para
   * los lectores de pantalla (descripción accesible del botón).
   */
  description: ReactNode
  onExport: (format: ExportFormat) => Promise<ExportResult>
  /** Con `count` el botón muestra la cantidad seleccionada. */
  count?: number
  /** Ya no se muestra: «Exportar» es siempre solo el ícono con su tooltip (decisión del usuario, 2026-12-09). */
  texto?: string
  onExported?: () => void
  errorMessage?: string
  /** Antes abría un Dialog encima de otro; el menú desplegable ya no lo necesita. Se ignora. */
  nested?: boolean
  disabled?: boolean
  /** Reemplaza al `label` solo en el tooltip (p. ej. el aviso de "solo en línea"). */
  tooltip?: string | null
}

/**
 * «Exportar» de todo el proyecto: un menú desplegable Excel / PDF, sin diálogo intermedio (como Matrícula, LIS.4/LIS.5).
 * Exporta con los filtros o la selección de la pantalla y avisa el resultado.
 */
export function ExportDialog({
  label,
  description,
  onExport,
  count,
  onExported,
  errorMessage,
  disabled = false,
  tooltip,
}: ExportDialogProps) {
  const { notify } = useNotify()

  const exportar = useMutation({
    mutationFn: onExport,
    onSuccess: (result) => {
      if (result.status === "error") {
        notify(result.message, { variant: "error" })
        return
      }
      notify(result.message)
      onExported?.()
    },
    onError: (error) => {
      notify(errorMessage ?? getErrorMessage(error), { variant: "error" })
    },
  })

  const enMenu = useEnMenuAcciones()
  const seleccion = count != null

  // Dentro del ⋮ «Más acciones» del celular (`AccionesSecundarias`): dos ítems directos, sin submenú.
  if (enMenu) {
    const cantidad = seleccion ? ` (${count})` : ""
    const inactivo = disabled || exportar.isPending
    return (
      <>
        <DropdownMenuItem disabled={inactivo} onClick={() => exportar.mutate("excel")}>
          <FileXlsIcon />
          Exportar a Excel{cantidad}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={inactivo} onClick={() => exportar.mutate("pdf")}>
          <FilePdfIcon />
          Exportar a PDF{cantidad}
        </DropdownMenuItem>
      </>
    )
  }
  const icono = exportar.isPending ? (
    <SpinnerIcon data-icon="inline-start" className="animate-spin" aria-hidden="true" />
  ) : (
    <FileDownloadOutlinedIcon data-icon="inline-start" aria-hidden="true" />
  )
  const descripcion = typeof description === "string" ? description : undefined

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  color="neutral"
                  size={seleccion ? "sm" : "icon-sm"}
                  aria-label={label}
                  aria-description={descripcion}
                  disabled={disabled || exportar.isPending}
                />
              }
            />
          }
        >
          {seleccion ? (
            <>
              {icono}
              <span aria-hidden="true" className="tabular-nums">
                ({count})
              </span>
            </>
          ) : exportar.isPending ? (
            <SpinnerIcon className="animate-spin" />
          ) : (
            <FileDownloadOutlinedIcon />
          )}
        </TooltipTrigger>
        <TooltipContent>{tooltip ?? label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => exportar.mutate("excel")}>
          <FileXlsIcon />
          Excel
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportar.mutate("pdf")}>
          <FilePdfIcon />
          PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
