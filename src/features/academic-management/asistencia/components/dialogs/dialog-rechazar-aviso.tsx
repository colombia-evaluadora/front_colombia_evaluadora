import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { SpinnerIcon, XCircleIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"

import type { AvisoAusencia } from "@/features/academic-management/asistencia/api/query/use-avisos-ausencia-query"

const MAX_MOTIVO = 200
const MIN_MOTIVO = 5
const AYUDA_MOTIVO = "De 5 a 200 caracteres. Lo ve el acudiente."

/** `dd/MM/yyyy` de un `yyyy-mm-dd` del back (sin pasar por `Date`: el back manda la fecha local). */
function ddMmAaaa(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
}

/** Regla 123: el motivo del rechazo, de 5 a 200 caracteres (lo ve el acudiente). */
export function validarMotivo(motivo: string): string | null {
  const texto = motivo.trim()
  if (texto.length === 0) return "El motivo del rechazo es obligatorio."
  if (texto.length < MIN_MOTIVO) return `El motivo del rechazo debe tener al menos ${MIN_MOTIVO} caracteres.`
  if (texto.length > MAX_MOTIVO) return `El motivo del rechazo no puede superar los ${MAX_MOTIVO} caracteres.`
  return null
}

interface DialogRechazarAvisoProps {
  aviso: AvisoAusencia | null
  onOpenChange: (abierto: boolean) => void
  onRechazar: (motivo: string) => void
  pendiente: boolean
}

/**
 * Regla 123: rechazar el aviso de ausencia del grupo. El motivo lo ve el
 * acudiente; la ausencia sigue sin justificar.
 */
export function DialogRechazarAviso({ aviso, onOpenChange, onRechazar, pendiente }: DialogRechazarAvisoProps) {
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState<string | null>(null)

  // Cada aviso abre el modal con el motivo vacío.
  useEffect(() => {
    if (aviso) {
      setMotivo("")
      setError(null)
    }
  }, [aviso])

  return (
    <Dialog
      open={aviso != null}
      onOpenChange={(abierto) => {
        if (pendiente) return
        if (!abierto) onOpenChange(false)
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Rechazar el aviso de ausencia</DialogTitle>
        </DialogHeader>

        {aviso && (
          <p className="text-sm">
            Aviso de <b>{aviso.estudiante}</b>: {ddMmAaaa(aviso.fecha)} · {aviso.asignatura} · {aviso.tipoAusencia}.
          </p>
        )}

        <form
          id="form-rechazar-aviso"
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const problema = validarMotivo(motivo)
            setError(problema)
            if (problema) return
            onRechazar(motivo.trim())
          }}
        >
          <Field variant="outlined" data-invalid={error ? "true" : undefined}>
            <FieldLabel htmlFor="motivo-rechazo-aviso">Motivo del rechazo*</FieldLabel>
            <Textarea
              id="motivo-rechazo-aviso"
              kind="texto-largo"
              value={motivo}
              maxLength={MAX_MOTIVO}
              aria-invalid={error ? true : undefined}
              onChange={(e) => setMotivo(e.target.value)}
              className={TEXTAREA_OUTLINED}
            />
            <div className="flex items-center justify-between gap-4">
              <FieldDescription>{AYUDA_MOTIVO}</FieldDescription>
              <span className="text-xs tabular-nums text-muted-foreground">
                {motivo.length} / {MAX_MOTIVO}
              </span>
            </div>
            {error && <FieldError>{error}</FieldError>}
          </Field>
        </form>

        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button
            variant="outline"
            color="neutral"
            size="sm"
            disabled={pendiente}
            onClick={() => onOpenChange(false)}
          >
            <XCircleIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            variant="fill"
            color="destructive"
            size="sm"
            type="submit"
            form="form-rechazar-aviso"
            disabled={pendiente}
            aria-busy={pendiente}
          >
            {pendiente ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <XCircleIcon data-icon="inline-start" />
            )}
            Rechazar aviso
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
