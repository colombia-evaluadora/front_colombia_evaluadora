import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { LoadingLabel } from "@/components/offline/loading-label"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import {
  useAplicacionAdaptacionCatalogQuery,
  type AplicacionAdaptacionOption,
} from "@/features/planeador/api/query/catalogos-lista-valor"
import { useCorregirAplicacionMutation } from "@/features/planeador/api/mutations/use-corregir-aplicacion"
import type { SeguimientoAdaptacion } from "@/features/planeador/api/types/seguimiento-adaptaciones"
import {
  CampoAplicacion,
  CampoSoloLectura,
  ListaEvidencias,
} from "@/features/planeador/components/seguimiento-adaptaciones/campos-aplicacion"
import { TablaHistorialAplicacion } from "@/features/planeador/components/seguimiento-adaptaciones/tabla-historial-aplicacion"
import {
  MOTIVO_CORRECCION_MAX,
  RESULTADO_MAX,
  correccionCambiaValor,
  correccionTieneCambios,
  corregirAplicacionSchema,
  resumenAdaptacion,
  textoAplicacion,
  type CorregirAplicacionValues,
} from "@/features/planeador/lib/seguimiento-adaptaciones"

const FORM_ID = "corregir-aplicacion-form"

export type ModoCorreccion = "corregir" | "historial"

interface DialogCorregirAplicacionProps {
  actividadId: number
  fila: SeguimientoAdaptacion | null
  /** `historial`: solo la tabla de cambios, sin el formulario. */
  modo: ModoCorreccion
  onClose: () => void
}

/** A.2.ADA.3. Se monta con la fila elegida y se desmonta al cerrar. */
export function DialogCorregirAplicacion({ actividadId, fila, modo, onClose }: DialogCorregirAplicacionProps) {
  if (!fila) return null
  return modo === "historial" ? (
    <HistorialContent key={fila.id} actividadId={actividadId} fila={fila} onClose={onClose} />
  ) : (
    <CorregirCarga key={fila.id} actividadId={actividadId} fila={fila} onClose={onClose} />
  )
}

function HistorialContent({
  actividadId,
  fila,
  onClose,
}: {
  actividadId: number
  fila: SeguimientoAdaptacion
  onClose: () => void
}) {
  return (
    <Dialog open onOpenChange={(siguiente) => !siguiente && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Historial de {resumenAdaptacion(fila)}</DialogTitle>
        </DialogHeader>
        <ListaEvidencias evidencias={fila.evidencias} />
        <TablaHistorialAplicacion actividadId={actividadId} pkAdaptacionEstudiante={fila.id} />
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Espera el catálogo para prellenar la aplicación vigente: `defaultValues` se lee una vez al montar. */
function CorregirCarga({
  actividadId,
  fila,
  onClose,
}: {
  actividadId: number
  fila: SeguimientoAdaptacion
  onClose: () => void
}) {
  const catalogo = useAplicacionAdaptacionCatalogQuery()

  if (catalogo.data) {
    return <CorregirContent actividadId={actividadId} fila={fila} opciones={catalogo.data} onClose={onClose} />
  }
  return (
    <Dialog open onOpenChange={(siguiente) => !siguiente && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Corregir un registro de aplicación</DialogTitle>
        </DialogHeader>
        {catalogo.isError ? (
          <p className="text-red text-sm" role="alert">
            {getErrorMessage(catalogo.error)}
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">
            <LoadingLabel>Cargando…</LoadingLabel>
          </p>
        )}
        <DialogFooter>
          {catalogo.isError && (
            <Button type="button" variant="outline" color="neutral" onClick={() => void catalogo.refetch()}>
              Reintentar
            </Button>
          )}
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function aplicacionVigente(fila: SeguimientoAdaptacion, opciones: AplicacionAdaptacionOption[]): number {
  const opcion = opciones.find((o) => o.codigo === fila.aplicacionCodigo || o.nombre === fila.aplicacion)
  return opcion?.id ?? 0
}

function CorregirContent({
  actividadId,
  fila,
  opciones,
  onClose,
}: {
  actividadId: number
  fila: SeguimientoAdaptacion
  opciones: AplicacionAdaptacionOption[]
  onClose: () => void
}) {
  const { notify } = useNotify()
  const soloEnLinea = useOnlineOnly()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [descartarAbierto, setDescartarAbierto] = useState(false)

  const corregir = useCorregirAplicacionMutation({
    mutationConfig: {
      onSuccess: () => {
        notify("Corrección registrada.")
        onClose()
      },
      onError: (error) => setNotice({ id: Date.now(), message: getErrorMessage(error) }),
    },
  })

  const inicial = { aplicacion: aplicacionVigente(fila, opciones), resultado: fila.observacion ?? "" }
  const defaultValues: CorregirAplicacionValues = { ...inicial, motivo: "" }
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: corregirAplicacionSchema },
    onSubmit: ({ value }) =>
      corregir.mutateAsync({
        actividadId,
        pkAdaptacionEstudiante: fila.id,
        aplicacion: value.aplicacion,
        resultado: value.resultado,
        motivo: value.motivo,
      }),
  })

  const valores = useStore(form.store, (s) => s.values)
  const sucio = correccionTieneCambios(inicial, valores)
  const puedeGuardar = correccionCambiaValor(inicial, valores)
  const guardando = corregir.isPending

  function pedirCierre() {
    if (guardando) return
    if (sucio) setDescartarAbierto(true)
    else onClose()
  }

  return (
    <Dialog open onOpenChange={(siguiente) => !siguiente && pedirCierre()}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl" inert={descartarAbierto}>
        <DialogHeader>
          <DialogTitle>Corregir un registro de aplicación</DialogTitle>
        </DialogHeader>
        <div
          role="status"
          className="border-blue-stroke bg-blue-22 text-foreground flex items-center gap-3 rounded-md border px-4 py-2 text-sm"
        >
          <InfoIcon className="size-5 shrink-0" />
          <span>La corrección conserva el valor anterior y no elimina la fila.</span>
        </div>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
          className="flex flex-col gap-5"
        >
          <CampoSoloLectura id="corregir-adaptacion-estudiante" label="Adaptación y estudiante" value={resumenAdaptacion(fila)} />

          <form.AppField name="aplicacion">
            {() => <CampoAplicacion opciones={opciones} disabled={guardando} valorAnterior={textoAplicacion(fila)} />}
          </form.AppField>

          <form.AppField name="resultado">
            {(f) => (
              <f.TextareaField
                label="Resultado observado o motivo"
                required
                maxLength={RESULTADO_MAX}
                rows={3}
                kind="texto-largo"
                disabled={guardando}
              />
            )}
          </form.AppField>

          <form.AppField name="motivo">
            {(f) => (
              <f.TextareaField
                label="Motivo de la corrección"
                required
                maxLength={MOTIVO_CORRECCION_MAX}
                rows={3}
                kind="texto-largo"
                disabled={guardando}
              />
            )}
          </form.AppField>
        </form>

        <TablaHistorialAplicacion actividadId={actividadId} pkAdaptacionEstudiante={fila.id} />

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
              disabled={!puedeGuardar || guardando || soloEnLinea.disabled}
              title={soloEnLinea.tooltip ?? undefined}
              aria-busy={guardando}
            >
              {guardando ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Guardar corrección
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
      <ConfirmDiscardDialog open={descartarAbierto} onOpenChange={setDescartarAbierto} onConfirm={onClose} />
    </Dialog>
  )
}
