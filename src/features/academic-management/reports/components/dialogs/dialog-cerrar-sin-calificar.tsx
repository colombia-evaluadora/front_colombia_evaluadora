import { z } from "zod"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LockIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { useAppForm } from "@/lib/forms"
import { maxLength, minLength, required } from "@/lib/forms/messages"

import { useCerrarSinCalificarMutation } from "@/features/academic-management/reports/api/mutations/use-cerrar-sin-calificar"

const FORM_ID = "form-cerrar-sin-calificar"
const MOTIVO_MIN = 10
const MOTIVO_MAX = 500

const schema = z.object({
  motivo: z
    .string()
    .trim()
    .min(1, required("El motivo"))
    .min(MOTIVO_MIN, minLength(MOTIVO_MIN, "El motivo"))
    .max(MOTIVO_MAX, maxLength(MOTIVO_MAX, "El motivo")),
})

export interface CierreSinCalificarDestino {
  matriculaId: number
  asignaturaId: number
  estudiante: string
  asignatura: string
}

interface Props {
  destino: CierreSinCalificarDestino | null
  onOpenChange: (open: boolean) => void
  onCerrada: (mensaje: string) => void
}

/** A.5.CIE.3: cierra la asignatura de un estudiante como Sin calificar en el año, con motivo obligatorio. */
export function DialogCerrarSinCalificar({ destino, onOpenChange, onCerrada }: Props) {
  const cerrar = useCerrarSinCalificarMutation()

  const form = useAppForm({
    defaultValues: { motivo: "" },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      if (!destino) return
      cerrar.mutate(
        { matriculaId: destino.matriculaId, asignaturaId: destino.asignaturaId, motivo: value.motivo },
        {
          onSuccess: () => {
            onCerrada(`${destino.asignatura} de ${destino.estudiante} quedó Sin calificar.`)
            handleOpenChange(false)
          },
        },
      )
    },
    onSubmitInvalid: () => document.getElementById("motivo")?.focus(),
  })

  function handleOpenChange(open: boolean) {
    if (cerrar.isPending) return
    if (!open) {
      form.reset()
      cerrar.reset()
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={destino != null} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 text-orange" />
            Cerrar {destino?.asignatura} como Sin calificar
          </DialogTitle>
          <DialogDescription>
            {destino?.asignatura} de <strong>{destino?.estudiante}</strong> quedará Sin calificar en el año: no
            contará como aprobada ni reprobada, y se ejecutará su cierre académico.
          </DialogDescription>
        </DialogHeader>

        <ErrorNoticeBanner error={cerrar.error} />

        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">
            {(f) => (
              <f.TextareaField
                kind="texto-largo"
                label="Motivo"
                required
                maxLength={MOTIVO_MAX}
                rows={4}
                description={`Entre ${MOTIVO_MIN} y ${MOTIVO_MAX} caracteres`}
              />
            )}
          </form.AppField>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            color="neutral"
            size="sm"
            disabled={cerrar.isPending}
            onClick={() => handleOpenChange(false)}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <form.Subscribe selector={(st) => st.values.motivo.trim().length >= MOTIVO_MIN}>
            {(motivoValido) => (
              <Button
                type="submit"
                form={FORM_ID}
                color="destructive"
                size="sm"
                disabled={cerrar.isPending || !motivoValido}
                aria-busy={cerrar.isPending}
              >
                {cerrar.isPending ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <LockIcon data-icon="inline-start" />
                )}
                Cerrar como Sin calificar
              </Button>
            )}
          </form.Subscribe>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
