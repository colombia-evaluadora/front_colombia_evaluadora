import { useState, type ReactNode } from "react"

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
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldLabel } from "@/components/ui/field"
import { PaperPlaneTiltIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

export const MOTIVO_MIN = 10
export const MOTIVO_MAX = 500

interface DialogCorregirResultadoProps {
  open: boolean
  enviando: boolean
  /** Qué se corrige y a qué valor pasa; el aviso del Supervisor de sede va incluido. */
  descripcion: ReactNode
  onEnviar: (motivo: string) => void
  onCancelar: () => void
}

/** Corrección con el periodo No calificable: exige motivo y queda en aprobación del Supervisor de sede. */
export function DialogCorregirResultado({ open, enviando, descripcion, onEnviar, onCancelar }: DialogCorregirResultadoProps) {
  const [motivo, setMotivo] = useState("")
  const [abierto, setAbierto] = useState(open)
  const soloEnLinea = useOnlineOnly()
  if (open !== abierto) {
    setAbierto(open)
    if (open) setMotivo("")
  }
  const largo = motivo.trim().length
  const valido = largo >= MOTIVO_MIN && largo <= MOTIVO_MAX

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !enviando && onCancelar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Corregir un resultado</AlertDialogTitle>
          <AlertDialogDescription render={<div />}>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <Field variant="outlined">
          <FieldLabel htmlFor="motivo-correccion">
            Motivo de la corrección<span data-required-mark="">*</span>
          </FieldLabel>
          <Textarea placeholder="Agregar"
            kind="texto-largo"
            id="motivo-correccion"
            rows={3}
            value={motivo}
            maxLength={MOTIVO_MAX}
            className={TEXTAREA_OUTLINED}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <span className="flex justify-end">
            <CharacterCounter value={motivo} max={MOTIVO_MAX} />
          </span>
        </Field>
        <AlertDialogFooter>
          <span className="text-muted-foreground mr-auto self-center text-xs">
            Los campos marcados con * son obligatorios
          </span>
          <AlertDialogCancel variant="outline" color="neutral" disabled={enviando}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <Button
            color="primary"
            disabled={!valido || enviando || soloEnLinea.disabled}
            title={soloEnLinea.tooltip ?? undefined}
            onClick={() => onEnviar(motivo.trim())}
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
