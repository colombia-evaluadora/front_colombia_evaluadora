import type { ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"

/**
 * Confirmación roja de Cancelar prematrícula (W.5.PRE.2a) y Cancelar traslado (W.5.TRA.1): dice el efecto, el botón
 * principal lleva el verbo en rojo (quita lo pedido) y Volver cierra sin hacer nada. El error queda en el modal.
 */
export function DialogConfirmarAccion({
  open,
  titulo,
  children,
  accion,
  icono,
  pending,
  error,
  onConfirmar,
  onClose,
}: {
  open: boolean
  titulo: string
  children: ReactNode
  accion: string
  icono: ReactNode
  pending: boolean
  error: unknown
  onConfirmar: () => void
  onClose: () => void
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) onClose()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 shrink-0 text-red" aria-hidden />
            {titulo}
          </AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <Alert variant="destructive">
            <WarningIcon aria-hidden="true" />
            <AlertDescription>{getErrorMessage(error)}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={pending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <Button color="destructive" disabled={pending} onClick={onConfirmar}>
            {pending ? <Spinner data-icon="inline-start" /> : icono}
            {accion}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
