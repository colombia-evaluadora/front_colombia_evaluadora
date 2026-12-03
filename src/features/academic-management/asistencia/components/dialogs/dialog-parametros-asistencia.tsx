import { useState } from "react"
import { z } from "zod"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, GearIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"

import { useGuardarAsistenciaParametros } from "@/features/academic-management/asistencia/api/mutations/use-asistencia-parametros-mutation"
import { useAsistenciaParametrosQuery } from "@/features/academic-management/asistencia/api/query/use-asistencia-parametros-query"
import type { ParametrosAsistencia } from "@/features/academic-management/asistencia/api/types/parametros"

const FORM_ID = "parametros-asistencia-form"

const schema = z.object({
  umbral: z
    .number({ error: "El umbral es obligatorio." })
    .refine((v) => !Number.isNaN(v), "El umbral es obligatorio.")
    .refine((v) => Number.isInteger(v) && v >= 1 && v <= 100, "El umbral va de 1 a 100 %."),
})

/** A.4.PAR.1: botón Parámetros de la cabecera de Asistencias (menú PARAM_AUSENTISMO). */
export function BotonParametrosAsistencia({ sede }: { sede: number }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" color="neutral" onClick={() => setOpen(true)}>
        <GearIcon data-icon="inline-start" />
        Parámetros
      </Button>
      {open && <DialogParametrosAsistencia sede={sede} onClose={() => setOpen(false)} />}
    </>
  )
}

/** A.4.PAR.2 / PAR.2a: Parámetros del ausentismo crónico (Regla 122). Editar lo dice `puedeEditar` del back. */
function DialogParametrosAsistencia({ sede, onClose }: { sede: number; onClose: () => void }) {
  const { data, error, isPending } = useAsistenciaParametrosQuery(sede)
  // El form se monta con los datos ya cargados: arranca del umbral vigente.
  if (data) return <ParametrosForm key={sede} parametros={data} sede={sede} onClose={onClose} />
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Parámetros del ausentismo crónico</DialogTitle>
        </DialogHeader>
        {isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <SpinnerIcon className="size-4 animate-spin" /> Cargando…
          </p>
        ) : (
          <NoticeBanner notice={{ id: 1, message: getErrorMessage(error) }} onClose={onClose} variant="error" />
        )}
      </DialogContent>
    </Dialog>
  )
}


function ParametrosForm({
  parametros,
  sede,
  onClose,
}: {
  parametros: ParametrosAsistencia
  sede: number
  onClose: () => void
}) {
  const soloLectura = !parametros.puedeEditar
  const { notify } = useNotify()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)
  const guardar = useGuardarAsistenciaParametros()
  const inicial = { umbral: parametros.umbralAusentismoCronico }

  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: schema },
    onSubmit: ({ value }) =>
      guardar.mutate(
        { sede, umbral: value.umbral },
        {
          onSuccess: () => {
            onClose()
            notify("Parámetros del ausentismo crónico guardados.")
          },
          onError: (e) => setNotice({ id: Date.now(), message: getErrorMessage(e) }),
        },
      ),
  })

  const sucio = (umbral: number) => umbral !== inicial.umbral

  function requestClose() {
    if (guardar.isPending) return
    if (sucio(form.state.values.umbral)) {
      setConfirmDiscardOpen(true)
      return
    }
    onClose()
  }

  return (
    // Escape y click afuera pasan por la confirmación de descarte.
    <Dialog open onOpenChange={(next) => !next && requestClose()}>
      <DialogContent className="sm:max-w-md" showCloseButton={false} inert={confirmDiscardOpen}>
        <DialogHeader>
          <DialogTitle>Parámetros del ausentismo crónico</DialogTitle>
        </DialogHeader>
        {soloLectura && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <InfoIcon className="size-4 shrink-0 text-primary" />
            Solo el Administrador del establecimiento modifica estos parámetros.
          </p>
        )}
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <FormDisabledProvider disabled={soloLectura}>
            <form.AppField name="umbral">
              {(f) => (
                <f.NumberField
                  label="Umbral de ausentismo crónico (%)"
                  required={!soloLectura}
                  valueAs="number"
                  maxDigits={3}
                  max={100}
                  suffix="%"
                  description={`De 1 a 100 % (por defecto ${parametros.predeterminado}). Porcentaje de sesiones con No asistió que hace crónico el ausentismo de un estudiante en el Período Académico.`}
                />
              )}
            </form.AppField>
          </FormDisabledProvider>
        </form>
        <DialogFooter className="sm:items-center">
          {soloLectura ? (
            <Button variant="outline" color="neutral" size="sm" type="button" onClick={onClose}>
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          ) : (
            <form.Subscribe selector={(st) => sucio(st.values.umbral)}>
              {(cambio) => (
                <>
                  <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
                  <Button variant="outline" color="neutral" size="sm" type="button" onClick={requestClose}>
                    <XIcon data-icon="inline-start" />
                    {cambio ? "Cancelar" : "Cerrar"}
                  </Button>
                  <Button
                    size="sm"
                    type="submit"
                    color="primary"
                    form={FORM_ID}
                    disabled={!cambio || guardar.isPending}
                    aria-busy={guardar.isPending}
                  >
                    {guardar.isPending ? (
                      <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                    ) : (
                      <FloppyDiskIcon data-icon="inline-start" />
                    )}
                    Guardar
                  </Button>
                </>
              )}
            </form.Subscribe>
          )}
        </DialogFooter>
      </DialogContent>
      <ConfirmDiscardDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        onConfirm={() => {
          setConfirmDiscardOpen(false)
          onClose()
        }}
      />
    </Dialog>
  )
}
