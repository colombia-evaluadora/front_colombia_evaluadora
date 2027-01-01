import { useState } from "react"

import { CampoAdjunto } from "@/components/campo-adjunto"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"

const EVIDENCIA_MAX_MB = 10

interface DialogMatricularYSolicitarProps {
  nombre: string
  /** Establecimiento donde sigue Cursando. */
  institucion: string
  saving: boolean
  onCancel: () => void
  onConfirm: (evidencia: File) => void
}

/**
 * SOL.1: el estudiante sigue Cursando en otro establecimiento. La matrícula
 * aquí se crea igual y se pide el retiro allá, con evidencia obligatoria.
 */
export function DialogMatricularYSolicitar({
  nombre,
  institucion,
  saving,
  onCancel,
  onConfirm,
}: DialogMatricularYSolicitarProps) {
  const [evidencia, setEvidencia] = useState<File | null>(null)
  const [intentado, setIntentado] = useState(false)

  function confirmar() {
    setIntentado(true)
    if (evidencia) onConfirm(evidencia)
  }

  const mensajeError = intentado && !evidencia ? "Adjunte la evidencia." : undefined

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Agregar estudiante › Matrícula</DialogTitle>
          <DialogDescription>
            {nombre} sigue Cursando en {institucion}. Se pedirá su retiro allá; la matrícula aquí se crea igual.
          </DialogDescription>
        </DialogHeader>
        <CampoAdjunto
          id="solicitud-evidencia"
          label="Evidencia"
          required
          archivos={evidencia ? [evidencia] : []}
          onChange={(a) => setEvidencia((a[0] as File | undefined) ?? null)}
          maxMb={EVIDENCIA_MAX_MB}
          error={mensajeError}
          descripcion={`Soporte del traslado (p. ej. certificado o carta del acudiente). PDF, JPG o PNG · máx. ${EVIDENCIA_MAX_MB} MB.`}
        />
        <DialogFooter>
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" size="sm" disabled={saving} onClick={onCancel}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="button" variant="fill" color="primary" size="sm" disabled={saving} aria-busy={saving} onClick={confirmar}>
            {saving ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <CheckIcon data-icon="inline-start" />}
            Matricular y solicitar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
