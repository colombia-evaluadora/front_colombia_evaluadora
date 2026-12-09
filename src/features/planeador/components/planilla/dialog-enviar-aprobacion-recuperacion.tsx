import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { PaperPlaneTiltIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

interface DialogEnviarAprobacionRecuperacionProps {
  open: boolean
  enviando: boolean
  cantidad: number
  ejecucion: string
  onEnviar: () => void
  onCancelar: () => void
}

/** A.2.REG.11 */
export function DialogEnviarAprobacionRecuperacion({ open, enviando, cantidad, ejecucion, onEnviar, onCancelar }: DialogEnviarAprobacionRecuperacionProps) {
  const soloEnLinea = useOnlineOnly()
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !enviando && onCancelar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Enviar a aprobación</AlertDialogTitle>
          <AlertDialogDescription>
            Se enviarán al Supervisor de sede las notas de recuperación de {cantidad}{" "}
            {cantidad === 1 ? "estudiante" : "estudiantes"} de {ejecucion}. No se aplican hasta que se aprueben y,
            mientras tanto, no se pueden cambiar.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={enviando}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <Button
            color="primary"
            disabled={enviando || soloEnLinea.disabled}
            title={soloEnLinea.tooltip ?? undefined}
            onClick={onEnviar}
          >
            {enviando ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <PaperPlaneTiltIcon data-icon="inline-start" />
            )}
            Enviar a aprobación
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
