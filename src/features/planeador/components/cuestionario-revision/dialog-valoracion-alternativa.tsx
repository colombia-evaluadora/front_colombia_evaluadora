import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { SoportesUpload } from "@/features/gestion-estudiantil/commons/components/soportes-upload"
import { useValoracionAlternativaMutation } from "@/features/planeador/api/mutations/use-cuestionario-mutaciones"
import { AvisoAmbar } from "@/features/planeador/components/cuestionario-revision/aviso-ambar"
import { avisarCuestionario } from "@/features/planeador/lib/aviso-cuestionario"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { parsePuntaje } from "@/features/planeador/lib/cuestionario-validaciones"
import {
  EVIDENCIA_ARCHIVOS_MAX,
  EVIDENCIA_ENLACE_MAX,
  MOTIVO_ALTERNATIVA_MAX,
  validarEvidenciaAlternativa,
  validarResultadoAlternativa,
} from "@/features/planeador/lib/revision-cuestionario"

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
  const [enlace, setEnlace] = useState("")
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
  const errorEvidencia = validarEvidenciaAlternativa(evidencia.length, enlace)
  const sucio = resultado !== "" || motivo !== "" || evidencia.length > 0 || enlace !== ""

  function guardar() {
    setIntentoGuardar(true)
    if (errorResultado || errorMotivo || errorEvidencia) return
    registrar.mutate({
      actividadId,
      pkTactividadEstudiante,
      porcentaje: parsePuntaje(resultado) ?? 0,
      motivo,
      archivos: evidencia,
      enlace,
    })
  }

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !registrar.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Valoración por medio alternativo — {estudiante}</DialogTitle>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-5">
          <AvisoAmbar>
            Reemplaza el resultado del instrumento para este estudiante, no suma otra nota y cierra sus oportunidades
            digitales. Se publica con las mismas reglas.
          </AvisoAmbar>

          <Field variant="outlined" data-invalid={intentoGuardar && !!errorResultado}>
            <FieldLabel htmlFor="alternativa-resultado">
              Resultado (%)<span data-required-mark="">*</span>
            </FieldLabel>
            <InputGroup>
              <InputGroupInput placeholder="Agregar"
                id="alternativa-resultado"
                inputMode="decimal"
                maxLength={5}
                value={resultado}
                aria-invalid={intentoGuardar && !!errorResultado}
                onChange={(e) => setResultado(e.target.value.replace(/[^\d.,]/g, ""))}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>%</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            {intentoGuardar && errorResultado && <FieldError errors={[{ message: errorResultado }]} />}
          </Field>

          <div className="flex flex-col gap-3">
            <SoportesUpload
              label="Evidencia *"
              archivos={evidencia}
              onChange={setEvidencia}
              max={EVIDENCIA_ARCHIVOS_MAX}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              ayuda="PDF, DOC, DOCX, JPG o PNG · hasta 3 archivos · 10 MB cada uno"
              disabled={registrar.isPending}
            />
            <Field variant="outlined">
              <FieldLabel htmlFor="alternativa-enlace">Enlace</FieldLabel>
              <Input placeholder="Agregar"
                id="alternativa-enlace"
                type="url"
                maxLength={EVIDENCIA_ENLACE_MAX}
                value={enlace}
                disabled={registrar.isPending}
                aria-invalid={intentoGuardar && !!errorEvidencia}
                onChange={(e) => setEnlace(e.target.value)}
              />
            </Field>
            <p className="text-muted-foreground text-xs">Adjuntar archivo o pegar un enlace</p>
            {intentoGuardar && errorEvidencia && <p className="text-red text-xs">{errorEvidencia}</p>}
          </div>

          <Field variant="outlined" data-invalid={intentoGuardar && !!errorMotivo}>
            <FieldLabel htmlFor="alternativa-motivo">
              Motivo<span data-required-mark="">*</span>
            </FieldLabel>
            <Textarea placeholder="Agregar"
              id="alternativa-motivo"
              className={`${TEXTAREA_OUTLINED} field-sizing-fixed min-w-0 break-words [overflow-wrap:anywhere]`}
              rows={3}
              maxLength={MOTIVO_ALTERNATIVA_MAX}
              value={motivo}
              aria-invalid={intentoGuardar && !!errorMotivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
            {intentoGuardar && errorMotivo && <FieldError errors={[{ message: errorMotivo }]} />}
            <span className="text-muted-foreground block text-right text-xs">
              {motivo.length} / {MOTIVO_ALTERNATIVA_MAX}
            </span>
          </Field>
          <ErrorNoticeBanner error={registrar.error} />
        </div>
        <DialogFooter>
          <p className="text-muted-foreground mr-auto text-xs">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" disabled={registrar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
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
