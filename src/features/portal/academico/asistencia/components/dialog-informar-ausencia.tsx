import { useState } from "react"

import { CampoArchivo } from "@/components/campo-archivo"
import { useNotify } from "@/components/notice/notice-context"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { SelectOpciones } from "@/components/select-opciones"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { PaperPlaneTiltIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { useInformarAusencia } from "@/features/portal/academico/api/mutations/use-informar-ausencia"
import type { AusenciaPorInformar } from "@/features/portal/academico/api/types"
import {
  ayudaLimite,
  claveAusencia,
  MAX_EXCUSA_MB,
  opcionesAusencia,
  validarAviso,
  type ErroresAviso,
} from "@/features/portal/academico/utils/asistencia"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  matriculaId: number
  ausencias: AusenciaPorInformar[]
}

/** W.2.AVI.1: el acudiente informa una falla con una explicación, una excusa o ambas. */
export function DialogInformarAusencia({ open, onOpenChange, ...resto }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* El formulario se monta al abrir: cada apertura empieza vacía. */}
      <DialogContent className="sm:max-w-lg">{open && <Formulario onOpenChange={onOpenChange} {...resto} />}</DialogContent>
    </Dialog>
  )
}

function Formulario({ onOpenChange, matriculaId, ausencias }: Omit<Props, "open">) {
  const { notify } = useNotify()
  const informar = useInformarAusencia()
  const [ausencia, setAusencia] = useState("")
  const [explicacion, setExplicacion] = useState("")
  const [excusa, setExcusa] = useState<File | null>(null)
  const [errores, setErrores] = useState<ErroresAviso>({})
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)

  const hayCambios = ausencia !== "" || explicacion !== "" || excusa != null
  const elegida = ausencias.find((a) => claveAusencia(a) === ausencia)

  const enviar = async () => {
    const encontrados = validarAviso({ ausencia, explicacion, excusa })
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0 || !elegida) return
    try {
      await informar.mutateAsync({
        matriculaId,
        fecha: elegida.fecha,
        asignaturaId: elegida.asignaturaId,
        explicacion,
        excusa,
      })
      notify("Aviso enviado. El Responsable de grupo lo revisará.", { variant: "success" })
      onOpenChange(false)
    } catch (error) {
      setErrorEnvio(getErrorMessage(error))
    }
  }

  const limpiar = () => {
    setAusencia("")
    setExplicacion("")
    setExcusa(null)
    setErrores({})
    setErrorEnvio(null)
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Informar una ausencia</DialogTitle>
      </DialogHeader>
      {errorEnvio && (
        <NoticeBanner notice={{ id: 1, message: errorEnvio }} variant="error" onClose={() => setErrorEnvio(null)} />
      )}
      <form
        id="form-informar-ausencia"
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          void enviar()
        }}
      >
        <Field data-invalid={errores.ausencia ? true : undefined}>
          <FieldLabel htmlFor="aviso-ausencia">
            Ausencia <span className="text-red">*</span>
          </FieldLabel>
          <SelectOpciones
            id="aviso-ausencia"
            variant="outlined"
            opciones={opcionesAusencia(ausencias)}
            value={ausencia}
            onValueChange={setAusencia}
            aria-required
            aria-invalid={Boolean(errores.ausencia)}
          />
          {errores.ausencia ? <FieldError>{errores.ausencia}</FieldError> : <FieldDescription>{ayudaLimite(elegida)}</FieldDescription>}
        </Field>
        <Field data-invalid={errores.explicacion ? true : undefined}>
          <FieldLabel htmlFor="aviso-explicacion">Explicación</FieldLabel>
          <Textarea
            className={TEXTAREA_OUTLINED}
            id="aviso-explicacion"
            value={explicacion}
            maxLength={200}
            rows={4}
            aria-invalid={Boolean(errores.explicacion)}
            onChange={(e) => setExplicacion(e.target.value)}
          />
          <div className="flex justify-between gap-2">
            {errores.explicacion ? <FieldError>{errores.explicacion}</FieldError> : <span />}
            <span className="text-muted-foreground text-xs tabular-nums">{explicacion.length} / 200</span>
          </div>
        </Field>
        <CampoArchivo
          id="aviso-excusa"
          label="Excusa"
          archivo={excusa}
          onChange={setExcusa}
          accept=".pdf,.jpg,.jpeg,.png"
          textoBoton="Cargar archivo"
          descripcion={`PDF, JPG o PNG, hasta ${MAX_EXCUSA_MB} MB.`}
          error={errores.excusa}
        />
      </form>
      <DialogFooter className="items-center">
        <span className="text-muted-foreground mr-auto text-xs">Los campos marcados con * son obligatorios</span>
        <Button
          variant="outline"
          color="neutral"
          disabled={informar.isPending}
          onClick={() => (hayCambios ? limpiar() : onOpenChange(false))}
        >
          <XIcon data-icon="inline-start" />
          {hayCambios ? "Cancelar" : "Cerrar"}
        </Button>
        <Button type="submit" form="form-informar-ausencia" disabled={!hayCambios || informar.isPending} aria-busy={informar.isPending}>
          {informar.isPending ? (
            <SpinnerIcon data-icon="inline-start" className="animate-spin" />
          ) : (
            <PaperPlaneTiltIcon data-icon="inline-start" />
          )}
          Enviar
        </Button>
      </DialogFooter>
    </>
  )
}
