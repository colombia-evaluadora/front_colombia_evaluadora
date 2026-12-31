import type { ReactNode } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { SpinnerIcon, XIcon } from "@/components/ui/icons"

/**
 * Confirmación del módulo (Publicar cronograma, Inactivar protocolo…). El primario va en rojo solo si borra o quita
 * acceso o información (ui-reglas-13); Inactivar va en azul. Se cierra al terminar, no al pulsar: si el back rechaza, el error se ve aquí mismo.
 */
export function DialogoConfirmar({
  titulo,
  children,
  accion,
  icono,
  iconoTitulo,
  destructiva = false,
  pendiente,
  error,
  onConfirmar,
  onClose,
}: {
  titulo: string
  children?: ReactNode
  accion: string
  icono: ReactNode
  /** Ícono junto al título (p. ej. la advertencia de Cerrar ciclo, D.1.CIC.4). */
  iconoTitulo?: ReactNode
  destructiva?: boolean
  pendiente: boolean
  error?: unknown
  onConfirmar: () => void
  onClose: () => void
}) {
  return (
    <AlertDialog open onOpenChange={(o) => !o && !pendiente && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className={iconoTitulo ? "flex items-center gap-2" : undefined}>
            {iconoTitulo}
            {titulo}
          </AlertDialogTitle>
          {children ? <AlertDialogDescription render={<div className="flex flex-col gap-2" />}>{children}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        {error ? <ErrorNoticeBanner error={error} /> : null}
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={pendiente}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color={destructiva ? "destructive" : "primary"}
            disabled={pendiente}
            onClick={(e) => {
              e.preventDefault()
              // El segundo clic de un doble clic llega antes de que `pendiente` deshabilite el botón.
              if (e.detail <= 1) onConfirmar()
            }}
          >
            {pendiente ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : icono}
            {accion}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
