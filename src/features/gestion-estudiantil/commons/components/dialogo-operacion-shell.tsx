import type { ReactNode } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { XIcon } from "@/components/ui/icons"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"

interface Props {
  titulo: string
  /** Línea bajo el título (chips y datos del registro, como en los modales del prototipo). */
  resumen?: ReactNode
  onClose: () => void
  /** Error del backend (22023, 42501…): se muestra tal cual en un banner dentro del modal. */
  error: unknown
  pending: boolean
  confirmar: { label: string; icon: ReactNode; color?: "destructive"; onClick: () => void; disabled?: boolean }
  /** G.3.CIT.5 rotula el botón secundario «Volver». */
  cancelarLabel?: string
  /**
   * «Guardar sin cambios = deshabilitado» (CLAUDE.md §13): con cambios, el botón secundario es «Cancelar» y deshace
   * en lugar de cerrar. Sin esta prop, el secundario cierra el modal.
   */
  onCancelar?: () => void
  /** Los modales de solo confirmación (sin campos) no llevan la nota de obligatorios. */
  sinCampos?: boolean
  className?: string
  children: ReactNode
}

/**
 * Estructura común de los modales de operación de Citaciones y compromisos: título, resumen, error del
 * backend, campos, nota de obligatorios y pie Cancelar (outline neutral) / acción. Cada modal se monta
 * solo mientras está abierto, así su estado arranca limpio en cada apertura.
 */
export function DialogoOperacionShell({
  titulo,
  resumen,
  onClose,
  error,
  pending,
  confirmar,
  cancelarLabel = "Cancelar",
  onCancelar,
  sinCampos = false,
  className = "sm:max-w-xl",
  children,
}: Props) {
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className={className}>
        <DialogHeader>
          {/* Un nombre de archivo sin espacios no debe ensanchar el modal: se parte donde haga falta. */}
          <DialogTitle className="[overflow-wrap:anywhere]">{titulo}</DialogTitle>
          {resumen && <DialogDescription render={<div />}>{resumen}</DialogDescription>}
        </DialogHeader>
        <ErrorNoticeBanner error={error} />
        {children}
        <DialogFooter className="sm:items-center">
          {/* Nota de obligatorios a la izquierda, en la misma línea que los botones. */}
          {!sinCampos && <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>}
          {onCancelar ? (
            <Button size="sm" type="button" variant="outline" color="neutral" disabled={pending} onClick={onCancelar}>
              <XIcon data-icon="inline-start" />
              {cancelarLabel}
            </Button>
          ) : (
            <DialogClose render={<Button size="sm" type="button" variant="outline" color="neutral" disabled={pending} />}>
              <XIcon data-icon="inline-start" />
              {cancelarLabel}
            </DialogClose>
          )}
          <Button size="sm" type="button" color={confirmar.color} disabled={pending || confirmar.disabled} onClick={confirmar.onClick}>
            <IconoCarga cargando={pending}>{confirmar.icon}</IconoCarga>
            {confirmar.label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
