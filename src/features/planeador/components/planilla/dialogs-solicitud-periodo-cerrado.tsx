import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { CheckCircleIcon, XIcon } from "@/components/ui/icons"

interface DialogSolicitudEnviadaProps {
  open: boolean
  onCerrar: () => void
}

export function DialogSolicitudEnviada({ open, onCerrar }: DialogSolicitudEnviadaProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCerrar()}>
      <AlertDialogContent className="data-[size=default]:sm:max-w-[30rem]">
        <AlertDialogHeader className="w-full justify-items-center text-center sm:group-data-[size=default]/alert-dialog-content:place-items-center sm:group-data-[size=default]/alert-dialog-content:text-center">
          <CheckCircleIcon className="text-green mx-auto size-14" />
          <AlertDialogTitle className="text-center">Solicitud enviada con éxito.</AlertDialogTitle>
          <AlertDialogDescription className="text-center">
            El administrador ha sido notificado y revisará los cambios realizados.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center">
          <Button variant="fill" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
