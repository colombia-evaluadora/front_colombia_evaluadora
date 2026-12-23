import type { ReactNode } from "react"

import { PencilIcon, TrashIcon, WarningIcon } from "@/components/ui/icons"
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

interface ConfirmDiscardDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  /** Bloques (secciones) con cambios: el modal los nombra, como pide P.3. */
  bloques?: string[]
  /** Textos para otros contextos (p. ej. cambiar de pestaña en vez de salir). */
  title?: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
}

function enumerar(bloques: string[]) {
  const nombres = bloques.map((b) => <strong key={b}>{b}</strong>)
  if (nombres.length === 1) return nombres
  return [...nombres.slice(0, -1).flatMap((n, i) => (i ? [", ", n] : [n])), " y ", nombres.at(-1)]
}

// Confirmación de Cancelar o salir con cambios sin guardar (Guía UX 4.4, patrón P.3): «¿Descartar los cambios?»,
// nombra los bloques con cambios y ofrece «Seguir editando» (por defecto) y «Descartar cambios» (en rojo).
// La reusan los diálogos y pantallas de alta/edición (Cancelar, "X", overlay, Escape o navegación).
export function ConfirmDiscardDialog({
  open,
  onOpenChange,
  onConfirm,
  bloques,
  title = "¿Descartar los cambios?",
  description,
  confirmLabel = "Descartar cambios",
  cancelLabel = "Seguir editando",
}: ConfirmDiscardDialogProps) {
  const texto =
    description ??
    (bloques?.length ? (
      <>Hay cambios sin guardar en {enumerar(bloques)}. Si sale ahora, se perderán.</>
    ) : (
      "Hay cambios sin guardar. Si sale ahora, se perderán."
    ))
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 shrink-0 text-yellow" aria-hidden="true" />
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription>{texto}</AlertDialogDescription>
        </AlertDialogHeader>
        {/* Reglas de UI: Seguir editando con borde y lápiz; Descartar (papelera), al final. */}
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral">
            <PencilIcon data-icon="inline-start" />
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction color="destructive" onClick={onConfirm}>
            <TrashIcon data-icon="inline-start" />
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
