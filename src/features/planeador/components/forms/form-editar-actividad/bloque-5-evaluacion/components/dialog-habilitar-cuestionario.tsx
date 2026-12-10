import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckCircleIcon, CheckIcon, InfoIcon, XCircleIcon, XIcon } from "@/components/ui/icons"

export interface ComprobacionHabilitar {
  id: string
  texto: string
  ok: boolean
}

interface DialogHabilitarCuestionarioProps {
  comprobaciones: ComprobacionHabilitar[]
  /** `dd/MM` de la apertura. */
  dia: string
  /** `HH:mm` de la apertura. */
  hora: string
  pendiente: boolean
  error: unknown
  onConfirmar: () => void
  onCerrar: () => void
}

/** A.2.CUE.2: comprobaciones previas; con alguna en ✖ el botón queda bloqueado. */
export function DialogHabilitarCuestionario({
  comprobaciones,
  dia,
  hora,
  pendiente,
  error,
  onConfirmar,
  onCerrar,
}: DialogHabilitarCuestionarioProps) {
  const completo = comprobaciones.every((c) => c.ok)
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !pendiente && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <InfoIcon className="text-primary size-5" />
            Habilitar cuestionario
          </DialogTitle>
          <DialogDescription render={<div className="flex flex-col gap-3" />}>
            <ul className="flex flex-col gap-1.5">
              {comprobaciones.map((c) => (
                <li key={c.id} className="text-foreground flex items-center gap-2 text-sm">
                  {c.ok ? (
                    <CheckCircleIcon className="text-green size-5" aria-label="Cumple" />
                  ) : (
                    <XCircleIcon className="text-red size-5" aria-label="No cumple" />
                  )}
                  {c.texto}
                </li>
              ))}
            </ul>
            {completo && (
              <p className="text-foreground">
                Los estudiantes podrán responder desde el {dia} a las {hora}.
              </p>
            )}
            <p className="text-muted-foreground">Habilitar para responder no publica resultados.</p>
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={error} />
        <DialogFooter>
          <Button variant="outline" color="neutral" type="button" disabled={pendiente} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button color="primary" type="button" disabled={!completo || pendiente} onClick={onConfirmar}>
            <CheckIcon data-icon="inline-start" />
            Habilitar cuestionario
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
