import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { EyeIcon, FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** Acciones de la cabecera de un formulario de la base: Vista previa, las propias, Cancelar (Cerrar sin cambios) y Guardar. */
export function AccionesFormulario({
  hayCambios,
  guardando,
  soloLectura,
  sinVistaPrevia,
  onVistaPrevia,
  onSalir,
  onCancelar,
  onGuardar,
  children,
}: {
  hayCambios: boolean
  guardando: boolean
  soloLectura: boolean
  /** Por qué aún no hay vista previa; deshabilita el botón. */
  sinVistaPrevia?: string
  onVistaPrevia: () => void
  onSalir: () => void
  onCancelar: () => void
  onGuardar: () => void
  /** Acciones propias, entre Vista previa y Cancelar. */
  children?: ReactNode
}) {
  const vistaPrevia = (
    <Button type="button" size="sm" variant="outline" color="neutral" disabled={Boolean(sinVistaPrevia)} onClick={onVistaPrevia}>
      <EyeIcon data-icon="inline-start" />
      Vista previa
    </Button>
  )
  const editando = hayCambios && !soloLectura
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      {sinVistaPrevia ? (
        <Tooltip>
          <TooltipTrigger render={<span tabIndex={0} className="inline-flex" />}>{vistaPrevia}</TooltipTrigger>
          <TooltipContent>{sinVistaPrevia}</TooltipContent>
        </Tooltip>
      ) : (
        vistaPrevia
      )}
      {children}
      <Button type="button" size="sm" variant="outline" color="neutral" disabled={guardando} onClick={editando ? onCancelar : onSalir}>
        <XIcon data-icon="inline-start" />
        {editando ? "Cancelar" : "Cerrar"}
      </Button>
      {!soloLectura && (
        <Button type="button" size="sm" disabled={!hayCambios || guardando} onClick={onGuardar}>
          <FloppyDiskIcon data-icon="inline-start" />
          Guardar
        </Button>
      )}
    </div>
  )
}
