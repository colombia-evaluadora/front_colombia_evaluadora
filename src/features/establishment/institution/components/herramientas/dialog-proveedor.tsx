import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { MarcoOpciones } from "@/components/marco-opciones"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import {
  isFieldInvalid,
  toFieldErrors,
  useAppForm,
  useFieldContext,
  useFormDisabled,
} from "@/lib/forms"

import { useGuardedDialog } from "@/features/establishment/academic-period/hooks/use-guarded-dialog"
import { useGuardarProveedor } from "@/features/establishment/institution/api/mutations/herramientas-externas"
import type {
  HerramientaExterna,
  ProveedorFormValues,
} from "@/features/establishment/institution/api/types/herramienta-externa"
import { CampoBloqueado } from "@/features/establishment/institution/components/campo-bloqueado"
import { DominiosField } from "@/features/establishment/institution/components/herramientas/dominios-field"
import {
  PROVEEDOR_MAX,
  proveedorFormSchema,
  URL_CREAR_MAX,
} from "@/features/establishment/institution/utils/herramientas-externas"

const FORM_ID = "form-proveedor-herramienta"

const VACIO: ProveedorFormValues = { proveedor: "", dominios: [], urlCrear: "", declaracion: false }

interface DialogProveedorProps {
  /** Fila desde la que se abre; null = cerrado. Con proveedor, la ventana es Modificar proveedor. */
  herramienta: HerramientaExterna | null
  establecimientoId: number | undefined
  onClose: () => void
}

/**
 * «Configurar proveedor — [Herramienta]» y «Modificar proveedor — [Herramienta]» (E.1.HER.2 y 2a; informe, 2.5
 * y Regla 118). La herramienta la fija la fila. Modificar vale para lo que se asocie desde ahora: lo ya
 * asociado conserva su enlace.
 */
export function DialogProveedor({ herramienta, establecimientoId, onClose }: DialogProveedorProps) {
  if (!herramienta) return null
  return (
    <ProveedorContent
      key={`${herramienta.herramientaId}-${herramienta.configuracionId ?? "nuevo"}`}
      herramienta={herramienta}
      establecimientoId={establecimientoId}
      onClose={onClose}
    />
  )
}

function ProveedorContent({
  herramienta,
  establecimientoId,
  onClose,
}: {
  herramienta: HerramientaExterna
  establecimientoId: number | undefined
  onClose: () => void
}) {
  const modificar = herramienta.configuracionId != null
  const { notify } = useNotify()
  const [notice, setNotice] = useState<Notice | null>(null)
  const guardar = useGuardarProveedor()
  const busy = guardar.isPending

  // Al modificar la declaración ya se hizo: viene marcada. Al configurar empieza sin marcar.
  const inicial: ProveedorFormValues = modificar
    ? {
        proveedor: herramienta.proveedor ?? "",
        dominios: herramienta.dominios,
        urlCrear: herramienta.urlCrear ?? "",
        declaracion: true,
      }
    : VACIO

  const form = useAppForm({
    defaultValues: inicial,
    validators: { onChange: proveedorFormSchema, onSubmit: proveedorFormSchema },
    onSubmit: async ({ value }) => {
      setNotice(null)
      try {
        await guardar.mutateAsync({
          configuracionId: herramienta.configuracionId,
          establecimientoId,
          herramientaId: herramienta.herramientaId,
          valores: value,
        })
        onClose()
        notify(modificar ? "Proveedor modificado." : "Proveedor configurado.", {
          variant: "success",
        })
      } catch (error) {
        setNotice({ id: Date.now(), message: getErrorMessage(error) })
      }
    },
  })

  const valores = useStore(form.store, (s) => s.values)
  const sucio = JSON.stringify(valores) !== JSON.stringify(inicial)

  const { confirmDiscardOpen, onOpenChange, discardDialogProps } = useGuardedDialog({
    isSaving: busy,
    isDirty: () => sucio,
    onOpen: () => {},
    onClose,
  })

  function deshacer() {
    form.reset(inicial)
    setNotice(null)
  }

  const titulo = `${modificar ? "Modificar" : "Configurar"} proveedor — ${herramienta.herramienta}`

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl" inert={confirmDiscardOpen}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription className="sr-only">
            Proveedor que abrirán los docentes en esta herramienta de los espacios académicos.
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />

        <form
          id={FORM_ID}
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="grid gap-x-4 gap-y-5 px-0.5 pt-2 pb-1 sm:grid-cols-2"
        >
          <CampoBloqueado
            id="proveedor-herramienta"
            label="Herramienta"
            valor={herramienta.herramienta}
          />
          <form.AppField name="proveedor">
            {(f) => (
              <f.TextField
                label="Proveedor"
                required
                maxLength={PROVEEDOR_MAX}
                showCounter
                placeholder="Nombre del servicio"
                disabled={busy}
              />
            )}
          </form.AppField>

          <div className="sm:col-span-2">
            <form.AppField name="dominios">
              {() => (
                <DominiosField
                  label="Dominios del proveedor"
                  required
                  description={
                    modificar
                      ? "Los docentes solo podrán enlazar estos dominios. Lo ya asociado conserva su enlace."
                      : "Los docentes solo podrán enlazar estos dominios. Hasta 5."
                  }
                />
              )}
            </form.AppField>
          </div>

          <div className="sm:col-span-2">
            <form.AppField name="urlCrear">
              {(f) => (
                <f.TextField
                  label="Dirección para crear"
                  maxLength={URL_CREAR_MAX}
                  placeholder="https://…"
                  description="Opcional. Con ella el docente ve el atajo «Crear en [Proveedor]»."
                  disabled={busy}
                />
              )}
            </form.AppField>
          </div>

          <div className="sm:col-span-2">
            <form.AppField name="declaracion">
              {() => <DeclaracionField disabled={busy} />}
            </form.AppField>
          </div>
        </form>

        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">
            Los campos marcados con * son obligatorios
          </p>
          {/* Sin cambios: Cerrar y Guardar deshabilitado; con cambios, Cancelar vuelve a como se abrió. */}
          <Button
            size="sm"
            type="button"
            variant="outline"
            color="neutral"
            disabled={busy}
            onClick={sucio ? deshacer : onClose}
          >
            <XIcon data-icon="inline-start" />
            {sucio ? "Cancelar" : "Cerrar"}
          </Button>
          <Button
            size="sm"
            type="submit"
            color="primary"
            form={FORM_ID}
            disabled={busy || !sucio}
            aria-busy={busy}
          >
            {busy ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <FloppyDiskIcon data-icon="inline-start" />
            )}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
      <ConfirmDiscardDialog {...discardDialogProps} />
    </Dialog>
  )
}

/**
 * Declaración de controles (Comunicaciones, Sección 5.6): casilla obligatoria sin rótulo aparte, el texto de la
 * casilla es el rótulo. Es del establecimiento: la plataforma no la comprueba.
 */
function DeclaracionField({ disabled }: { disabled?: boolean }) {
  const field = useFieldContext<boolean>()
  const state = useStore(field.store, (s) => s)
  const submissionAttempts = useStore(field.form.store, (s) => s.submissionAttempts)
  const formDisabled = useFormDisabled()
  const invalid = isFieldInvalid({ state }, submissionAttempts)
  const id = "proveedor-declaracion"
  return (
    <MarcoOpciones
      id={id}
      error={invalid ? toFieldErrors(state.meta.errors)[0]?.message : undefined}
      contentClassName="flex-nowrap items-start"
    >
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={Boolean(state.value)}
        disabled={disabled || formDisabled}
        aria-invalid={invalid || undefined}
        onCheckedChange={(marcada) => {
          field.handleChange(marcada === true)
          field.handleBlur()
        }}
      />
      <label htmlFor={id} className="cursor-pointer leading-snug">
        Declaro que este servicio cumple los controles de supervisión del docente, protección de
        menores y sin grabación por defecto (Comunicaciones, Sección 5.6).
        <span data-required-mark="" className="text-red">
          {" "}
          *
        </span>
      </label>
    </MarcoOpciones>
  )
}
