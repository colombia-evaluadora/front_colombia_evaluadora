import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { DropzoneArchivo } from "@/components/dropzone-archivo"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, SpinnerIcon } from "@/components/ui/icons"
import { useAppForm } from "@/lib/forms"
import { isFieldInvalid, toFieldErrors } from "@/lib/forms/field-state"

import { useGuardarModelo } from "@/features/configuracion-reportes/api/mutations/modelos-graficos"
import { modeloFormSchema, NOMBRE_MODELO_MAX, type ModeloFormValues } from "@/features/configuracion-reportes/api/schema-plantillas"
import { ESTADOS_MODELO, ETIQUETA_ESTADO_PLANTILLA, type ModeloPlantilla } from "@/features/configuracion-reportes/api/types-plantillas"
import { CampoInterruptor, CampoRadios } from "@/features/configuracion-reportes/components/campos-plantilla"
import { PieDialogoFormulario } from "@/features/configuracion-reportes/components/pie-dialogo-formulario"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { ArchivoImage } from "@/features/files/components/archivo-image"

const FORM_ID = "modelo-grafico"
const OPCIONES_ESTADO = ESTADOS_MODELO.map((e) => ({ value: e, label: ETIQUETA_ESTADO_PLANTILLA[e] }))
const mensaje = (errores: unknown[]) => toFieldErrors(errores)[0]?.message

/**
 * Nuevo modelo gráfico o modificarlo (R.2.MOD.3). El diseño se sube al guardar. El documento no se cambia después de crearlo y
 * el predeterminado no se desmarca: se marca otro.
 */
export function DialogModelo({
  modelo,
  documentos,
  onClose,
}: {
  /** null = nuevo. */
  modelo: ModeloPlantilla | null
  /** Los documentos que usan modelo gráfico. */
  documentos: { id: number; nombre: string }[]
  onClose: () => void
}) {
  const { notify } = useNotify()
  const guardar = useGuardarModelo()
  const [confirmarDescarte, setConfirmarDescarte] = useState(false)
  const inicial: ModeloFormValues = {
    documentoId: modelo ? String(modelo.documentoId) : "",
    nombre: modelo?.nombre ?? "",
    diseno: null,
    predeterminado: modelo?.predeterminado ?? false,
    estado: modelo?.estado ?? "ACTIVO",
  }
  const form = useAppForm({
    defaultValues: inicial,
    // El diseño se exige al crear, como el back (V830.14): los modelos sembrados no lo traen y deben poder modificarse.
    validators: { onSubmit: modeloFormSchema(modelo != null) },
    onSubmit: ({ value }) =>
      guardar.mutate(
        modelo
          ? {
              id: modelo.id,
              nombre: value.nombre.trim() !== modelo.nombre ? value.nombre : undefined,
              diseno: value.diseno,
              predeterminado: value.predeterminado !== modelo.predeterminado ? value.predeterminado : undefined,
              estado: value.estado !== modelo.estado ? value.estado : undefined,
            }
          : { id: null, ...value, documentoId: Number(value.documentoId) },
        {
          onSuccess: (guardado) => {
            notify(`El modelo «${guardado.nombre}» de ${guardado.documento} se guardó.`, { variant: "success" })
            onClose()
          },
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = valores.diseno != null || JSON.stringify(valores) !== JSON.stringify(inicial)
  const cerrar = () => {
    if (guardar.isPending) return
    if (cambios) setConfirmarDescarte(true)
    else onClose()
  }

  return (
    <>
      <Dialog open onOpenChange={(abierto) => !abierto && cerrar()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{modelo ? "Modificar modelo gráfico" : "Nuevo modelo gráfico"}</DialogTitle>
          </DialogHeader>
          <ErrorNoticeBanner error={guardar.error} />
          <form
            id={FORM_ID}
            // El input de archivo lleva `required`: sin esto el navegador bloquea el envío con su propio aviso.
            noValidate
            className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!guardar.isPending) void form.handleSubmit()
            }}
          >
            {modelo ? (
              <CampoSoloLectura id="modelo-documento" label="Documento" valor={modelo.documento} />
            ) : (
              <form.AppField name="documentoId">
                {(f) => <f.SelectField label="Documento" required options={documentos.map((d) => ({ value: String(d.id), label: d.nombre }))} />}
              </form.AppField>
            )}
            <form.AppField name="nombre">{(f) => <f.TextField label="Nombre" required maxLength={NOMBRE_MODELO_MAX} showCounter />}</form.AppField>
            <form.Field name="diseno">
              {(f) => (
                <div className="flex flex-col gap-2 sm:col-span-2">
                  {modelo?.archivoId != null && !f.state.value && (
                    <figure className="flex flex-col gap-1">
                      <ArchivoImage archivoId={modelo.archivoId} alt={`Diseño de ${modelo.nombre}`} className="max-h-40 w-full rounded-sm border border-border object-contain" />
                      <figcaption className="truncate text-xs text-muted-foreground">{modelo.archivoNombre}</figcaption>
                    </figure>
                  )}
                  <DropzoneArchivo
                    id="modelo-diseno"
                    label="Diseño"
                    required={modelo?.archivoId == null}
                    archivo={f.state.value}
                    onChange={f.handleChange}
                    accept=".png,image/png"
                    titulo={modelo?.archivoId != null ? "Arrastre o haga clic para reemplazar el diseño" : "Arrastre o haga clic para cargar el diseño"}
                    descripcion="Con su vista previa en PNG, máx. 2 MB"
                    disabled={guardar.isPending}
                    error={isFieldInvalid(f, intentos) ? mensaje(f.state.meta.errors) : undefined}
                  />
                </div>
              )}
            </form.Field>
            <form.Field name="predeterminado">
              {(f) => (
                <CampoInterruptor
                  id="modelo-predeterminado"
                  label="Predeterminado"
                  required
                  valor={f.state.value}
                  onChange={f.handleChange}
                  disabled={modelo?.predeterminado}
                  descripcion={modelo?.predeterminado ? "Para cambiarlo, marque otro modelo como predeterminado." : "Al marcarlo, el anterior deja de serlo."}
                />
              )}
            </form.Field>
            <form.Field name="estado">
              {(f) => (
                <CampoRadios
                  id="modelo-estado"
                  label="Estado"
                  required
                  valor={f.state.value}
                  onChange={f.handleChange}
                  opciones={OPCIONES_ESTADO}
                  error={isFieldInvalid(f, intentos) ? mensaje(f.state.meta.errors) : undefined}
                />
              )}
            </form.Field>
          </form>
          <PieDialogoFormulario
            formId={FORM_ID}
            cambios={cambios}
            pendiente={guardar.isPending}
            onCancelar={cerrar}
            icono={guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
            accion="Guardar"
          />
        </DialogContent>
      </Dialog>
      <ConfirmDiscardDialog open={confirmarDescarte} onOpenChange={setConfirmarDescarte} onConfirm={onClose} />
    </>
  )
}
