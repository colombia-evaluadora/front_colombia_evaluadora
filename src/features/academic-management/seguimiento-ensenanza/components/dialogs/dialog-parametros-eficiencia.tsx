import { useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { AccionBarra } from "@/components/layout/acciones-secundarias"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, GearIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"

import { useGuardarParametrosEficiencia } from "@/features/academic-management/seguimiento-ensenanza/api/mutations/use-guardar-parametros-mutation"
import { useSeguimientoParametrosQuery } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-parametros-query"
import {
  parametrosEficienciaSchema,
  type ParametrosEficienciaForm,
} from "@/features/academic-management/seguimiento-ensenanza/api/schema"
import type { ParametrosEficiencia } from "@/features/academic-management/seguimiento-ensenanza/api/types"
import {
  desdeElCierre,
  type RotuloEjecucion,
} from "@/features/academic-management/seguimiento-ensenanza/lib/rotulos-seguimiento"

const FORM_ID = "parametros-eficiencia-form"
const TITULO = "Parámetros de la eficiencia docente"

const ayuda = (desde: string) =>
  `De 1 a 10 días hábiles (por defecto 3), contados con el Calendario Académico desde ${desde}.`

/** A.3.LIS.1b: botón Parámetros del tablero. Lo ven todos los roles del tablero; guardar lo decide `puedeEditar`. */
export function BotonParametrosEficiencia({ puedeEditar, rotulo }: { puedeEditar: boolean; rotulo?: RotuloEjecucion }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <AccionBarra icono={<GearIcon data-icon="inline-start" />} texto="Parámetros" onClick={() => setOpen(true)} />
      {open && <DialogParametrosEficiencia puedeEditar={puedeEditar} rotulo={rotulo} onClose={() => setOpen(false)} />}
    </>
  )
}

function DialogParametrosEficiencia({
  puedeEditar,
  rotulo,
  onClose,
}: {
  puedeEditar: boolean
  rotulo?: RotuloEjecucion
  onClose: () => void
}) {
  const { data, error, isPending } = useSeguimientoParametrosQuery()
  // El form se monta con los datos ya cargados: arranca de lo vigente.
  if (data) return <ParametrosForm parametros={data} puedeEditar={puedeEditar} rotulo={rotulo} onClose={onClose} />
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{TITULO}</DialogTitle>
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
  puedeEditar,
  rotulo,
  onClose,
}: {
  parametros: ParametrosEficiencia
  puedeEditar: boolean
  rotulo?: RotuloEjecucion
  onClose: () => void
}) {
  const soloLectura = !puedeEditar
  const { notify } = useNotify()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)
  const guardar = useGuardarParametrosEficiencia()
  const inicial: ParametrosEficienciaForm = {
    diasAsistencia: parametros.diasAsistencia,
    diasEvaluaciones: parametros.diasEvaluaciones,
  }

  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: parametrosEficienciaSchema },
    onSubmit: ({ value }) =>
      guardar.mutate(value, {
        onSuccess: () => {
          onClose()
          notify("Parámetros de la eficiencia docente guardados.")
        },
        onError: (e) => setNotice({ id: Date.now(), message: getErrorMessage(e) }),
      }),
  })

  const sucio = (v: ParametrosEficienciaForm) =>
    v.diasAsistencia !== inicial.diasAsistencia || v.diasEvaluaciones !== inicial.diasEvaluaciones

  function requestClose() {
    if (guardar.isPending) return
    if (sucio(form.state.values)) {
      setConfirmDiscardOpen(true)
      return
    }
    onClose()
  }

  return (
    // Escape y click afuera pasan por la confirmación de descarte.
    <Dialog open onOpenChange={(next) => !next && requestClose()}>
      <DialogContent className="sm:max-w-md" inert={confirmDiscardOpen}>
        <DialogHeader>
          <DialogTitle>{TITULO}</DialogTitle>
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
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <FormDisabledProvider disabled={soloLectura}>
            <form.AppField name="diasAsistencia">
              {(f) => (
                <f.NumberField
                  label="Días hábiles para registrar la asistencia"
                  required={!soloLectura}
                  valueAs="number"
                  maxDigits={2}
                  max={10}
                  description={ayuda("la fecha de la sesión")}
                />
              )}
            </form.AppField>
            <form.AppField name="diasEvaluaciones">
              {(f) => (
                <f.NumberField
                  label="Días hábiles para registrar las evaluaciones"
                  required={!soloLectura}
                  valueAs="number"
                  maxDigits={2}
                  max={10}
                  description={ayuda(desdeElCierre(rotulo))}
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
            <form.Subscribe selector={(st) => sucio(st.values)}>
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
