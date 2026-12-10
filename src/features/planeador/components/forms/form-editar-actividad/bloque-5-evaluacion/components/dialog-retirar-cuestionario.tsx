import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PersonRemoveIcon, WarningIcon, XIcon } from "@/components/ui/icons"

interface DialogRetirarCuestionarioProps {
  /** Nombre de la actividad, en negrita en el aviso. */
  actividad: string
  pendiente: boolean
  error: unknown
  onConfirmar: () => void
  onCerrar: () => void
}

/** A.2.CUE.6: confirma retirar la disponibilidad antes del primer intento. */
export function DialogRetirarCuestionario({ actividad, pendiente, error, onConfirmar, onCerrar }: DialogRetirarCuestionarioProps) {
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !pendiente && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon className="text-yellow size-5" />
            Retirar disponibilidad
          </DialogTitle>
          <DialogDescription render={<div className="flex flex-col gap-2" />}>
            <p>
              Los estudiantes dejarán de ver <strong className="font-semibold">{actividad}</strong> y no podrán iniciarlo.
            </p>
            <p>Podrá corregir la definición y volver a habilitarlo; las correcciones conservan su historial.</p>
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={error} />
        <DialogFooter>
          <Button variant="outline" color="neutral" type="button" disabled={pendiente} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button color="destructive" type="button" disabled={pendiente} onClick={onConfirmar}>
            <PersonRemoveIcon data-icon="inline-start" />
            Retirar disponibilidad
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
