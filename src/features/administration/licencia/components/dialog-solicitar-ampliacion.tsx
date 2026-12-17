import { useState } from "react"

import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PaperPlaneTiltIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"

import { useSolicitarAmpliacion } from "@/features/administration/licencia/api/mutations/solicitar-ampliacion"
import {
  SOLICITUD_AMPLIACION_VACIA,
  solicitudAmpliacionSchema,
} from "@/features/administration/licencia/api/schema"
import { MOTIVO_MAX } from "@/features/administration/licencia/api/types"

const FORM_ID = "solicitud-ampliacion-form"

export const SOLICITUD_ENVIADA =
  "Solicitud enviada. SOLINCES la revisará y, si la aprueba, el cupo se actualizará sin reinstalar."

export function DialogSolicitarAmpliacion({
  cupoContratado,
  onClose,
}: {
  cupoContratado: number
  onClose: () => void
}) {
  const { notify } = useNotify()
  const [notice, setNotice] = useState<Notice | null>(null)

  const solicitar = useSolicitarAmpliacion({
    mutationConfig: {
      onSuccess: () => {
        notify(SOLICITUD_ENVIADA)
        onClose()
      },
      onError: (err) => setNotice({ id: Date.now(), message: getErrorMessage(err) }),
    },
  })

  const form = useAppForm({
    defaultValues: SOLICITUD_AMPLIACION_VACIA,
    validators: { onSubmit: solicitudAmpliacionSchema },
    onSubmit: ({ value }) =>
      solicitar.mutate({ cupoAdicional: Number(value.cupoAdicional), motivo: value.motivo.trim() }),
  })

  return (
    <Dialog open onOpenChange={(open) => !open && !solicitar.isPending && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Solicitar ampliación</DialogTitle>
          <DialogDescription>
            El cupo actual es de {cupoContratado} establecimientos; se mantiene hasta que SOLINCES emita la
            licencia actualizada.
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />

        <form
          id={FORM_ID}
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.AppField name="cupoAdicional">
            {(f) => <f.NumberField label="Cupo adicional solicitado" required maxDigits={5} placeholder="Ej. 10" />}
          </form.AppField>
          <form.AppField name="motivo">
            {(f) => (
              <f.TextareaField
                label="Motivo"
                required
                rows={3}
                maxLength={MOTIVO_MAX}
                placeholder="Ej. Se incorporan cuatro instituciones educativas del municipio en el año lectivo 2027."
              />
            )}
          </form.AppField>
        </form>

        <form.Subscribe selector={(s) => s.values.cupoAdicional === "" && s.values.motivo === ""}>
          {(sinCambios) => (
            <DialogFooter className="sm:items-center">
              <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
              <Button variant="outline" color="neutral" size="sm" type="button" disabled={solicitar.isPending} onClick={onClose}>
                <XIcon data-icon="inline-start" />
                {sinCambios ? "Cerrar" : "Cancelar"}
              </Button>
              <Button
                size="sm"
                color="primary"
                type="submit"
                form={FORM_ID}
                disabled={sinCambios || solicitar.isPending}
                aria-busy={solicitar.isPending}
              >
                {solicitar.isPending ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <PaperPlaneTiltIcon data-icon="inline-start" />
                )}
                Enviar solicitud
              </Button>
            </DialogFooter>
          )}
        </form.Subscribe>
      </DialogContent>
    </Dialog>
  )
}
