import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ControlPointIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { useAppForm } from "@/lib/forms"
import { getErrorMessage } from "@/lib/api-client"

import {
  ANEXO_EXTENSIONES,
  ANEXO_MAX_MB,
  ANEXO_TIPOS,
  anexoFormSchema,
  type AnexoFormValues,
} from "@/features/establishment/employees/api/schema"
import { ArchivoField } from "@/features/establishment/employees/components/forms/archivo-field"
import { problemaArchivo } from "@/features/establishment/employees/utils/archivo"

const FORM_ID = "documento-anexo-form"

interface DialogAnexoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Agrega el anexo (lo sube o lo deja pendiente); si tira, el error queda en el modal. */
  onAdd: (values: { name: string; description: string; file: File }) => Promise<void>
}

/** Modal de operación "Documento anexo" (Regla 81): los tres campos son obligatorios. */
export function DialogAnexo({ open, onOpenChange, onAdd }: DialogAnexoProps) {
  const [error, setError] = useState<{ id: number; message: string } | null>(null)
  const form = useAppForm({
    defaultValues: { name: "", description: "", file: null } as AnexoFormValues,
    validators: { onSubmit: anexoFormSchema },
    onSubmit: async ({ value }) => {
      try {
        await onAdd({ name: value.name.trim(), description: value.description.trim(), file: value.file as File })
        form.reset()
        onOpenChange(false)
      } catch (err) {
        setError({ id: Date.now(), message: getErrorMessage(err) })
      }
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (form.state.isSubmitting) return
        if (!next) {
          form.reset()
          setError(null)
        }
        onOpenChange(next)
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Documento anexo</DialogTitle>
        </DialogHeader>
        <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />
        <form
          id={FORM_ID}
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="name">
            {(f) => <f.TextField label="Nombre documento" required maxLength={100} showCounter placeholder="Ej.: Acta de posesión" />}
          </form.AppField>
          <form.AppField name="description">
            {(f) => <f.TextareaField kind="texto-largo" label="Descripción" required maxLength={500} rows={3} placeholder="Para qué requisito es el soporte" />}
          </form.AppField>
          <form.AppField name="file">
            {() => (
              <ArchivoField
                label="Archivo"
                required
                hint={`${ANEXO_TIPOS}; máximo ${ANEXO_MAX_MB} MB.`}
                extensions={ANEXO_EXTENSIONES}
                maxMb={ANEXO_MAX_MB}
              />
            )}
          </form.AppField>
        </form>
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <form.Subscribe
            selector={(s) => ({
              submitting: s.isSubmitting,
              sucio: s.values.name !== "" || s.values.description !== "" || s.values.file != null,
              // E.3.DOC.2a: Agregar queda inactivo mientras el archivo elegido tenga el error.
              archivoInvalido:
                problemaArchivo(s.values.file, { extensions: ANEXO_EXTENSIONES, maxMb: ANEXO_MAX_MB, tipos: ANEXO_TIPOS }) != null,
            })}
          >
            {({ submitting, sucio, archivoInvalido }) => (
              <>
                {/* Sin cambios, Cerrar; con cambios, Cancelar vuelve el formulario a vacío. */}
                <Button
                  variant="outline"
                  color="neutral"
                  type="button"
                  size="sm"
                  disabled={submitting}
                  onClick={() => (sucio ? form.reset() : onOpenChange(false))}
                >
                  <XIcon data-icon="inline-start" />
                  {sucio ? "Cancelar" : "Cerrar"}
                </Button>
                <Button
                  type="submit"
                  form={FORM_ID}
                  variant="fill"
                  color="primary"
                  size="sm"
                  disabled={submitting || !sucio || archivoInvalido}
                >
                  {submitting ? (
                    <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                  ) : (
                    <ControlPointIcon data-icon="inline-start" />
                  )}
                  Agregar
                </Button>
                </>
            )}
          </form.Subscribe>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
