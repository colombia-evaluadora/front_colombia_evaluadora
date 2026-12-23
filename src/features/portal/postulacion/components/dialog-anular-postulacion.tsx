import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { SelectOpciones } from "@/components/select-opciones"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ProhibitIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { required } from "@/lib/forms/messages"
import { useAnularPostulacion } from "@/features/portal/postulacion/api/mutations/acciones-postulacion"
import { useMotivosAnulacionQuery } from "@/features/portal/postulacion/api/query/use-postulacion-query"
import { avisarExito } from "@/features/portal/utils/avisos"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  matriculaId: number
  postulacionId: number
  numero: string
  estudiante: string
}

/** W.6.MOD.2: Anular postulación con su motivo obligatorio. El formulario se monta al abrir. */
export function DialogAnularPostulacion({ open, onOpenChange, ...resto }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && <Formulario onOpenChange={onOpenChange} {...resto} />}
      </DialogContent>
    </Dialog>
  )
}

function Formulario({
  onOpenChange,
  matriculaId,
  postulacionId,
  numero,
  estudiante,
}: Omit<Props, "open">) {
  const { notify } = useNotify()
  const anular = useAnularPostulacion()
  const { data: motivos = [] } = useMotivosAnulacionQuery(true)
  const [motivo, setMotivo] = useState("")
  const [intento, setIntento] = useState(false)
  const error = intento && !motivo ? required("El motivo de anulación") : null

  const confirmar = () => {
    setIntento(true)
    if (!motivo) return
    anular.mutate(
      { matriculaId, postulacionId, motivoId: Number(motivo) },
      {
        onSuccess: () => {
          onOpenChange(false)
          avisarExito(notify, `Se anuló la postulación ${numero}.`)
        },
      },
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <WarningIcon className="size-5 shrink-0 text-orange" aria-hidden />
          Anular postulación {numero}
        </DialogTitle>
        <DialogDescription>
          La postulación de <strong className="text-foreground">{estudiante}</strong> quedará
          Anulada y su opción quedará Descartada.
        </DialogDescription>
      </DialogHeader>
      {anular.error ? (
        <Alert variant="destructive">
          <WarningIcon aria-hidden="true" />
          <AlertDescription>{getErrorMessage(anular.error)}</AlertDescription>
        </Alert>
      ) : null}
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="motivo-anulacion">
          Motivo de anulación <span className="text-red">*</span>
        </FieldLabel>
        <SelectOpciones
          id="motivo-anulacion"
          variant="outlined"
          opciones={motivos}
          value={motivo}
          onValueChange={setMotivo}
          aria-required
          aria-invalid={Boolean(error)}
        />
        {error ? <FieldError>{error}</FieldError> : null}
      </Field>
      <DialogFooter className="items-center">
        <span className="mr-auto text-xs text-muted-foreground">
          Los campos marcados con * son obligatorios
        </span>
        <Button
          variant="outline"
          color="neutral"
          disabled={anular.isPending}
          onClick={() => onOpenChange(false)}
        >
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button color="destructive" disabled={anular.isPending} onClick={confirmar}>
          {anular.isPending ? (
            <SpinnerIcon data-icon="inline-start" className="animate-spin" />
          ) : (
            <ProhibitIcon data-icon="inline-start" />
          )}
          Anular postulación
        </Button>
      </DialogFooter>
    </>
  )
}
