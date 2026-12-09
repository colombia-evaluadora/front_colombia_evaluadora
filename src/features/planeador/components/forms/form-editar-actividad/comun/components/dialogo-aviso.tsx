import type { ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

/**
 * Modal informativo del formulario con textos literales del prototipo: FRM.7 «No se puede quitar al
 * estudiante» y FRM.9 «Cambios aplicados a las réplicas». Un solo botón principal (`Entendido`) más las
 * `acciones` extra que se pasen (p. ej. «Ver Seguimiento de adaptaciones»).
 */
export function DialogoAviso({
  abierto,
  titulo,
  onCerrar,
  acciones,
  children,
}: {
  abierto: boolean
  titulo: string
  onCerrar: () => void
  acciones?: ReactNode
  children: ReactNode
}) {
  return (
    <AlertDialog open={abierto} onOpenChange={(open) => !open && onCerrar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription render={<div />}>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {acciones}
          <AlertDialogAction type="button" color="primary" variant="fill" onClick={onCerrar}>
            Entendido
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
