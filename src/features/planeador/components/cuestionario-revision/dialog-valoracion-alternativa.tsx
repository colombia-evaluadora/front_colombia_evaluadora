import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { SoportesUpload } from "@/features/gestion-estudiantil/commons/components/soportes-upload"
import { useValoracionAlternativaMutation } from "@/features/planeador/api/mutations/use-cuestionario-mutaciones"
import { AvisoAmbar } from "@/features/planeador/components/cuestionario-revision/aviso-ambar"
import { avisarCuestionario } from "@/features/planeador/lib/aviso-cuestionario"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { parsePuntaje } from "@/features/planeador/lib/cuestionario-validaciones"
import { MOTIVO_ALTERNATIVA_MAX, validarResultadoAlternativa } from "@/features/planeador/lib/revision-cuestionario"

interface DialogValoracionAlternativaProps {
  actividadId: number
  pkTactividadEstudiante: number
  estudiante: string
  onCerrar: () => void
}

/** A.2.CUE.3d: resultado en porcentaje y motivo; reemplaza el resultado del instrumento del estudiante. */
export function DialogValoracionAlternativa({
  actividadId,
  pkTactividadEstudiante,
  estudiante,
  onCerrar,
}: DialogValoracionAlternativaProps) {
  const { notify } = useNotify()
  const [resultado, setResultado] = useState("")
  const [motivo, setMotivo] = useState("")
  const [evidencia, setEvidencia] = useState<File[]>([])
  const [intentoGuardar, setIntentoGuardar] = useState(false)

  const registrar = useValoracionAlternativaMutation({
    mutationConfig: {
      onSuccess: () => {
        avisarCuestionario(notify, "Valoración registrada.")
        onCerrar()
      },
    },
  })

  const errorResultado = validarResultadoAlternativa(resultado)
  const errorMotivo = motivo.trim() ? null : "Escriba el motivo."
  const errorEvidencia = evidencia.length > 0 ? null : "Adjunte la evidencia."
  const sucio = resultado !== "" || motivo !== "" || evidencia.length > 0

  function guardar() {
    setIntentoGuardar(true)
    if (errorResultado || errorMotivo || errorEvidencia) return
    registrar.mutate({
      actividadId,
      pkTactividadEstudiante,
      porcentaje: parsePuntaje(resultado) ?? 0,
      motivo,
      archivo: evidencia[0],
    })
  }

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !registrar.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Valoración por medio alternativo — {estudiante}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-5">
          <AvisoAmbar>
            Reemplaza el resultado del instrumento para este estudiante, no suma otra nota y cierra sus oportunidades
            digitales. Se publica con las mismas reglas.
          </AvisoAmbar>

          <Field variant="outlined" data-invalid={intentoGuardar && !!errorResultado}>
            <FieldLabel htmlFor="alternativa-resultado">
              Resultado (%)<span data-required-mark="">*</span>
            </FieldLabel>
            <Input
              id="alternativa-resultado"
              inputMode="decimal"
              maxLength={5}
              value={resultado}
              aria-invalid={intentoGuardar && !!errorResultado}
              onChange={(e) => setResultado(e.target.value.replace(/[^\d.,]/g, ""))}
            />
            {intentoGuardar && errorResultado && <FieldError errors={[{ message: errorResultado }]} />}
          </Field>

          <div className="flex flex-col gap-1">
            <SoportesUpload
              label="Evidencia *"
              archivos={evidencia}
              onChange={setEvidencia}
              max={1}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              ayuda="PDF, DOC, DOCX, JPG o PNG · un archivo · 10 MB"
              disabled={registrar.isPending}
            />
            {intentoGuardar && errorEvidencia && <p className="text-red text-xs">{errorEvidencia}</p>}
          </div>

          <Field variant="outlined" data-invalid={intentoGuardar && !!errorMotivo}>
            <FieldLabel htmlFor="alternativa-motivo">
              Motivo<span data-required-mark="">*</span>
            </FieldLabel>
            <Textarea
              id="alternativa-motivo"
              className={TEXTAREA_OUTLINED}
              rows={3}
              maxLength={MOTIVO_ALTERNATIVA_MAX}
              value={motivo}
              aria-invalid={intentoGuardar && !!errorMotivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
            {intentoGuardar && errorMotivo && <FieldError errors={[{ message: errorMotivo }]} />}
            <CharacterCounter value={motivo} max={MOTIVO_ALTERNATIVA_MAX} />
          </Field>
          <ErrorNoticeBanner error={registrar.error} />
        </div>
        <DialogFooter>
          <p className="text-muted-foreground mr-auto text-xs">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" disabled={registrar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            {sucio ? "Cancelar" : "Cerrar"}
          </Button>
          <Button color="primary" type="button" disabled={!sucio || registrar.isPending} onClick={guardar}>
            {registrar.isPending ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <FloppyDiskIcon data-icon="inline-start" />
            )}
            Registrar valoración
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
