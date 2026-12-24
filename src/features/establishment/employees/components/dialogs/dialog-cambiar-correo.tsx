import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { EnvelopeIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"

export interface CambioCorreoPendiente {
  nombre: string
  correoAnterior: string
  correoNuevo: string
}

const PASOS = [
  <>
    El correo nuevo no reemplaza al anterior hasta que se confirme con un enlace de un solo uso, válido por 24 horas,
    enviado a ese correo. Mientras tanto sigue vigente el anterior.
  </>,
  <>
    Al confirmarse, el correo anterior recibe un aviso con la fecha, la hora y quién hizo el cambio, y un enlace{" "}
    <em>No fui yo</em>, válido por 7 días, que devuelve el correo anterior y cierra todas las sesiones de la cuenta.
  </>,
  <>
    Durante las 24 horas siguientes a la confirmación, <em>¿Olvidó su contraseña?</em> no envía el enlace de
    recuperación a ningún correo de la cuenta.
  </>,
]

/** E.3.COR.2: confirma el cambio de correo de un funcionario antes de guardar (Regla 30). */
export function DialogCambiarCorreo({
  cambio,
  enviando,
  onCancelar,
  onConfirmar,
}: {
  cambio: CambioCorreoPendiente | null
  enviando: boolean
  onCancelar: () => void
  onConfirmar: () => void
}) {
  return (
    <AlertDialog open={cambio != null} onOpenChange={(abierto) => !abierto && !enviando && onCancelar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 shrink-0 text-yellow" aria-hidden="true" />
            Cambiar el correo de {cambio?.nombre}
          </AlertDialogTitle>
          <AlertDialogDescription render={<div />} className="flex flex-col gap-3 text-foreground">
            <p>
              Correo electrónico: <strong>{cambio?.correoAnterior}</strong> → <strong>{cambio?.correoNuevo}</strong>
            </p>
            <ol className="flex flex-col gap-2">
              {PASOS.map((paso, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-semibold text-primary">{i + 1}.</span>
                  <span>{paso}</span>
                </li>
              ))}
            </ol>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={enviando}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <Button color="primary" disabled={enviando} aria-busy={enviando} onClick={onConfirmar}>
            {enviando ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <EnvelopeIcon data-icon="inline-start" />
            )}
            Enviar enlace
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
