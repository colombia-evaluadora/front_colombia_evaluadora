import { useState } from "react"

import { Button } from "@/components/ui/button"
import { EyeIcon, FileTextIcon, SpinnerIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import { cn } from "@/lib/utils"

import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"
import type { SoporteVinculo } from "@/features/establishment/institution/api/types/vinculo"

interface SoportesVinculoProps {
  soportes: SoporteVinculo[]
  /** Con `onQuitar` (Modificar) cada soporte lleva su papelera. */
  onQuitar?: (archivoId: number) => void
  disabled?: boolean
  /** Error al abrir un soporte (p. ej. sin permiso). */
  onError?: (mensaje: string) => void
}

const peso = (bytes: number | null) =>
  bytes == null
    ? ""
    : bytes >= 1024 * 1024
      ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`

/**
 * Soportes ya guardados de un vínculo. Son reservados: se abren con un token de vista de pocos minutos que
 * file-service solo da al Administrador y al Gestor administrativo del establecimiento y al Superadministrador.
 */
export function SoportesVinculo({ soportes, onQuitar, disabled, onError }: SoportesVinculoProps) {
  const [abriendo, setAbriendo] = useState<number | null>(null)

  async function abrir(archivoId: number) {
    // La ventana se abre en el clic (si no, el navegador la bloquea) y luego recibe la URL.
    const ventana = window.open("", "_blank")
    setAbriendo(archivoId)
    try {
      const { url } = await fetchArchivoViewUrl(archivoId)
      if (ventana) ventana.location.href = url
      else window.open(url, "_blank", "noopener")
    } catch (error) {
      ventana?.close()
      onError?.(getErrorMessage(error))
    } finally {
      setAbriendo(null)
    }
  }

  if (soportes.length === 0) return <p className="text-sm text-muted-foreground">Sin soportes.</p>

  return (
    <ul className="flex flex-col gap-2">
      {soportes.map((s) => (
        <li
          key={s.archivoId}
          className="flex items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
        >
          <FileTextIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate" title={s.nombre}>
              {s.nombre}
            </p>
            {s.peso != null ? (
              <p className="text-xs text-muted-foreground">{peso(s.peso)}</p>
            ) : null}
          </div>
          <div className={cn("flex items-center gap-1", ACTIONS_BUTTON_HOVER_CLASS)}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    color="neutral"
                    size="icon-sm"
                    aria-label={`Ver ${s.nombre}`}
                    disabled={abriendo === s.archivoId}
                    onClick={() => abrir(s.archivoId)}
                  />
                }
              >
                {abriendo === s.archivoId ? <SpinnerIcon className="animate-spin" /> : <EyeIcon />}
              </TooltipTrigger>
              <TooltipContent>Ver soporte</TooltipContent>
            </Tooltip>
            {onQuitar ? (
              <BotonQuitar
                label={`Quitar ${s.nombre}`}
                disabled={disabled}
                onClick={() => onQuitar(s.archivoId)}
              />
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
