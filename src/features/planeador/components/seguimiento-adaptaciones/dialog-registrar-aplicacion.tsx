import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"

import { useAplicacionAdaptacionCatalogQuery } from "@/features/planeador/api/query/catalogos-lista-valor"
import { useRegistrarAplicacionMutation } from "@/features/planeador/api/mutations/use-registrar-aplicacion"
import type { SeguimientoAdaptacion } from "@/features/planeador/api/types/seguimiento-adaptaciones"
import {
  CampoAplicacion,
  CampoEvidencias,
  CampoSoloLectura,
} from "@/features/planeador/components/seguimiento-adaptaciones/campos-aplicacion"
import {
  RESULTADO_MAX,
  registrarAplicacionSchema,
  resumenAdaptacion,
  type RegistrarAplicacionValues,
} from "@/features/planeador/lib/seguimiento-adaptaciones"
import { parseDateValue } from "@/lib/date-value"

const FORM_ID = "registrar-aplicacion-form"

interface DialogRegistrarAplicacionProps {
  actividadId: number
  fila: SeguimientoAdaptacion | null
  onClose: () => void
}

/** A.2.ADA.2. Se monta con la fila elegida y se desmonta al cerrar: el form arranca limpio en cada apertura. */
export function DialogRegistrarAplicacion({ actividadId, fila, onClose }: DialogRegistrarAplicacionProps) {
  if (!fila) return null
  return <RegistrarContent key={fila.id} actividadId={actividadId} fila={fila} onClose={onClose} />
}

function RegistrarContent({
  actividadId,
  fila,
  onClose,
}: {
  actividadId: number
  fila: SeguimientoAdaptacion
  onClose: () => void
}) {
  const { notify } = useNotify()
  const soloEnLinea = useOnlineOnly()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [descartarAbierto, setDescartarAbierto] = useState(false)
  const catalogo = useAplicacionAdaptacionCatalogQuery()
  const hoy = todayDateOnly()

  const registrar = useRegistrarAplicacionMutation({
    mutationConfig: {
      onSuccess: () => {
        notify("Aplicación registrada.")
        onClose()
      },
      onError: (error) => setNotice({ id: Date.now(), message: getErrorMessage(error) }),
    },
  })

  const defaultValues: RegistrarAplicacionValues = { aplicacion: 0, fecha: hoy, resultado: "", evidencias: [] }
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: registrarAplicacionSchema },
    onSubmit: ({ value }) =>
      registrar.mutateAsync({
        actividadId,
        pkAdaptacionEstudiante: fila.id,
        aplicacion: value.aplicacion,
        fecha: value.fecha,
        resultado: value.resultado,
        evidencias: value.evidencias,
      }),
  })

  const valores = useStore(form.store, (s) => s.values)
  const sucio = valores.aplicacion !== 0 || valores.resultado !== "" || valores.fecha !== hoy || valores.evidencias.length > 0
  const guardando = registrar.isPending

  function pedirCierre() {
    if (guardando) return
    if (sucio) setDescartarAbierto(true)
    else onClose()
  }

  return (
    <Dialog open onOpenChange={(siguiente) => !siguiente && pedirCierre()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl" inert={descartarAbierto}>
        <DialogHeader>
          <DialogTitle>Registrar aplicación</DialogTitle>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
          className="flex flex-col gap-5"
        >
          <CampoSoloLectura id="registrar-adaptacion-estudiante" label="Adaptación y estudiante" value={resumenAdaptacion(fila)} />

          <form.AppField name="aplicacion">
            {() => <CampoAplicacion opciones={catalogo.data ?? []} disabled={guardando || catalogo.isPending} />}
          </form.AppField>
          {catalogo.isError && (
            <p className="text-red text-sm" role="alert">
              {getErrorMessage(catalogo.error)}
            </p>
          )}

          <form.AppField name="fecha">
            {(f) => (
              <f.DateField
                label="Fecha del registro de aplicación"
                required
                maxDate={parseDateValue(hoy)}
                description="No posterior a hoy."
                disabled={guardando}
              />
            )}
          </form.AppField>

          <form.AppField name="resultado">
            {(f) => (
              <f.TextareaField
                label="Resultado observado o motivo"
                required
                maxLength={RESULTADO_MAX}
                rows={4}
                kind="texto-largo"
                disabled={guardando}
              />
            )}
          </form.AppField>

          <form.AppField name="evidencias">
            {() => <CampoEvidencias actividadId={actividadId} pkAdaptacionEstudiante={fila.id} disabled={guardando} />}
          </form.AppField>

          <CampoSoloLectura id="registrar-registrado-por" label="Registrado por y fecha de guardado" value="Se completa al guardar" />
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-muted-foreground text-xs">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" color="neutral" disabled={guardando} onClick={pedirCierre}>
              <XIcon data-icon="inline-start" />
              {sucio ? "Cancelar" : "Cerrar"}
            </Button>
            <Button
              type="submit"
              form={FORM_ID}
              disabled={!sucio || guardando || soloEnLinea.disabled}
              title={soloEnLinea.tooltip ?? undefined}
              aria-busy={guardando}
            >
              {guardando ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Guardar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
      <ConfirmDiscardDialog open={descartarAbierto} onOpenChange={setDescartarAbierto} onConfirm={onClose} />
    </Dialog>
  )
}
