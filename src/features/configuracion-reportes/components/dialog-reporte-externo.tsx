import { useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, SpinnerIcon } from "@/components/ui/icons"

import { useCrearReporteExterno } from "@/features/configuracion-reportes/api/mutations/reportes-externos"
import { CamposCabeceraReporte } from "@/features/configuracion-reportes/components/campos-cabecera-reporte"
import { PieDialogoFormulario } from "@/features/configuracion-reportes/components/pie-dialogo-formulario"
import { CABECERA_VACIA, useCabeceraReporteForm } from "@/features/configuracion-reportes/hooks/use-cabecera-reporte-form"

const FORM_ID = "reporte-externo-nuevo"

/** Nuevo reporte externo (R.3.REP.4): nace en Borrador con la versión año.1; las columnas se agregan al configurarlo. */
export function DialogReporteExterno({ onClose, onCreado }: { onClose: () => void; onCreado: (id: number, nombre: string) => void }) {
  const { notify } = useNotify()
  const crear = useCrearReporteExterno()
  const [confirmarDescarte, setConfirmarDescarte] = useState(false)
  const { form, hayCambios } = useCabeceraReporteForm({
    inicial: CABECERA_VACIA,
    onGuardar: (valores) =>
      crear.mutate(valores, {
        onSuccess: (creado) => {
          notify(`«${valores.nombre.trim()}» se creó en Borrador con la versión ${creado.version}.`, { variant: "success" })
          onCreado(creado.id, valores.nombre.trim())
        },
      }),
  })
  const cerrar = () => {
    if (crear.isPending) return
    if (hayCambios) setConfirmarDescarte(true)
    else onClose()
  }

  return (
    <>
      <Dialog open onOpenChange={(abierto) => !abierto && cerrar()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nuevo reporte externo</DialogTitle>
          </DialogHeader>
          <ErrorNoticeBanner error={crear.error} />
          <form
            id={FORM_ID}
            noValidate
            className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!crear.isPending) void form.handleSubmit()
            }}
          >
            <CamposCabeceraReporte form={form} />
          </form>
          <PieDialogoFormulario
            formId={FORM_ID}
            cambios={hayCambios}
            pendiente={crear.isPending}
            onCancelar={cerrar}
            icono={crear.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
            accion="Guardar"
          />
        </DialogContent>
      </Dialog>
      <ConfirmDiscardDialog open={confirmarDescarte} onOpenChange={setConfirmarDescarte} onConfirm={onClose} />
    </>
  )
}
