import type { ReactNode } from "react"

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
 * Confirmaciones de la Sección 4.5: Publicar (S.14.PUB.1), Archivar (S.14.ARC.1), Cambiar lo que mide
 * (S.14.CON.1) y Eliminar un borrador (S.14.ELI.1). Solo Eliminar va en rojo (§13).
 */
export function DialogConfirmar({
  open,
  titulo,
  texto,
  accion,
  icono,
  destructiva = false,
  pendiente,
  onConfirmar,
  onClose,
}: {
  open: boolean
  titulo: string
  texto?: ReactNode
  accion: string
  icono: ReactNode
  destructiva?: boolean
  pendiente: boolean
  onConfirmar: () => void
  onClose: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && !pendiente && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          {texto ? <AlertDialogDescription>{texto}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={pendiente}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color={destructiva ? "destructive" : "primary"}
            disabled={pendiente}
            onClick={(e) => {
              // Se cierra al terminar, no al pulsar: si falla, el modal sigue abierto.
              e.preventDefault()
              onConfirmar()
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
