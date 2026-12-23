import { useState } from "react"

import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { PersonRemoveIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useAccionProceso } from "@/features/comunicaciones/procesos/api/procesos"
import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import {
  MAX_MOTIVO,
  retiroConVotos,
  sinAnio,
} from "@/features/portal/comunicaciones/mis-procesos/utils/mis-procesos"

/** M.4.POS.6 y M.4.POS.6a: retirar la candidatura con su motivo; con la votación abierta avisa al Administrador del proceso. */
export function DialogoRetirarCandidatura({
  m,
  onCerrar,
  onHecho,
}: {
  m: MiProceso
  onCerrar: () => void
  onHecho: () => void
}) {
  const accion = useAccionProceso()
  const [motivo, setMotivo] = useState("")
  const conVotos = retiroConVotos(m)

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 leading-normal">
            <WarningIcon aria-hidden className="size-6 shrink-0 text-yellow" />
            {conVotos
              ? "Retirar mi candidatura: la elección ya recibió votos"
              : `¿Retirar mi candidatura a ${sinAnio(m.nombre)}?`}
          </DialogTitle>
          <DialogDescription>
            {conVotos
              ? "Su opción no se elimina del tarjetón. Se avisará al Administrador del proceso para que suspenda la elección y se tramite lo que diga el reglamento."
              : "La candidatura queda como Retirada, con su fecha y su historial. No se puede volver a presentar."}
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={accion.isError ? accion.error : null} />
        <Field variant="outlined">
          <FieldLabel>
            Motivo
          </FieldLabel>
          <Textarea
            className={TEXTAREA_OUTLINED}
            value={motivo}
            maxLength={MAX_MOTIVO}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <CharacterCounter value={motivo} max={MAX_MOTIVO} />
        </Field>
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            color="destructive"
            disabled={accion.isPending}
            onClick={() =>
              accion.mutate({ ruta: `/postulaciones/${m.postulacion}/retirar`, cuerpo: motivo.trim() ? { MOTIVO: motivo.trim() } : {} }, { onSuccess: onHecho })
            }
          >
            <PersonRemoveIcon data-icon="inline-start" />
            {conVotos ? "Retirar y avisar" : "Retirar candidatura"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
