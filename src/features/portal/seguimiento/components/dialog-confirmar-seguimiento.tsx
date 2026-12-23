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
import { CheckIcon, InfoIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"

/** Confirmación de una acción sin vuelta atrás (aceptar, confirmar recibido): dice el efecto y deja el error en el modal. */
export function DialogConfirmarSeguimiento({
  open,
  titulo,
  children,
  accion,
  pending,
  error,
  onConfirmar,
  onClose,
}: {
  open: boolean
  titulo: string
  children: ReactNode
  accion: string
  pending: boolean
  error: unknown
  onConfirmar: () => void
  onClose: () => void
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(siguiente) => {
        if (!siguiente && !pending) onClose()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <InfoIcon className="size-5 shrink-0 text-blue" aria-hidden />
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
            Volver
          </AlertDialogCancel>
          <Button disabled={pending} onClick={onConfirmar}>
            {pending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            {accion}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
