import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ControlPointIcon, SpinnerIcon } from "@/components/ui/icons"
import { useAppForm } from "@/lib/forms"

import { useGuardarColumnaReporte } from "@/features/configuracion-reportes/api/mutations/reportes-externos"
import { columnaSchema } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import {
  LIMITES_REPORTE,
  type ColumnaReporte,
  type ColumnaValores,
  type DatoOpcion,
} from "@/features/configuracion-reportes/api/types-reportes-externos"
import { CampoInterruptor } from "@/features/configuracion-reportes/components/campos-plantilla"
import { PieDialogoFormulario } from "@/features/configuracion-reportes/components/pie-dialogo-formulario"
import { siguienteOrden } from "@/features/configuracion-reportes/lib/reportes-externos"

const FORM_ID = "reporte-externo-columna"

/** Agregar columna (R.3.CFG.1): el dato sale del catálogo de la unidad del reporte. */
export function DialogColumna({
  reporteId,
  columnas,
  datos,
  onClose,
}: {
  reporteId: number
  columnas: ColumnaReporte[]
  datos: DatoOpcion[]
  onClose: () => void
}) {
  const { notify } = useNotify()
  const guardar = useGuardarColumnaReporte()
  const [confirmarDescarte, setConfirmarDescarte] = useState(false)
  const orden = siguienteOrden(columnas)
  const inicial: ColumnaValores = { orden: orden != null ? String(orden) : "", encabezado: "", dato: "", formato: "", obligatorio: false }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: columnaSchema(columnas.map((c) => c.orden)) },
    onSubmit: ({ value }) =>
      guardar.mutate(
        { id: reporteId, columna: null, valores: value },
        {
          onSuccess: () => {
            notify(`La columna «${value.encabezado.trim()}» se agregó.`, { variant: "success" })
            onClose()
          },
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const cerrar = () => {
    if (guardar.isPending) return
    if (cambios) setConfirmarDescarte(true)
    else onClose()
  }

  return (
    <>
      <Dialog open onOpenChange={(abierto) => !abierto && cerrar()}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Agregar columna</DialogTitle>
          </DialogHeader>
          <ErrorNoticeBanner error={guardar.error} />
          <form
            id={FORM_ID}
            noValidate
            className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!guardar.isPending) void form.handleSubmit()
            }}
          >
            <form.AppField name="orden">
              {(f) => <f.NumberField label="Orden" required maxDigits={String(LIMITES_REPORTE.ordenMax).length} />}
            </form.AppField>
            <form.AppField name="encabezado">
              {(f) => <f.TextField label="Encabezado" required maxLength={LIMITES_REPORTE.encabezadoMax} showCounter />}
            </form.AppField>
            <form.AppField name="dato">
              {(f) => <f.SelectField label="Dato de la plataforma" required options={datos.map((d) => ({ value: String(d.id), label: d.nombre }))} />}
            </form.AppField>
            <form.AppField name="formato">
              {(f) => <f.TextField label="Formato" maxLength={LIMITES_REPORTE.formatoColumnaMax} description="Por ejemplo, AAAA-MM-DD." />}
            </form.AppField>
            <form.Field name="obligatorio">
              {(f) => (
                <CampoInterruptor
                  id="columna-obligatorio"
                  label="Obligatorio en el sistema externo"
                  required
                  valor={f.state.value}
                  onChange={f.handleChange}
                />
              )}
            </form.Field>
          </form>
          <PieDialogoFormulario
            formId={FORM_ID}
            cambios={cambios}
            pendiente={guardar.isPending}
            onCancelar={cerrar}
            icono={guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <ControlPointIcon data-icon="inline-start" />}
            accion="Agregar"
          />
        </DialogContent>
      </Dialog>
      <ConfirmDiscardDialog open={confirmarDescarte} onOpenChange={setConfirmarDescarte} onConfirm={onClose} />
    </>
  )
}
