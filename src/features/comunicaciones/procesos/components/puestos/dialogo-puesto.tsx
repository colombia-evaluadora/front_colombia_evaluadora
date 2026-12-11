import { useState } from "react"
import { z } from "zod"

import { ChipsSeleccion } from "@/components/chips-seleccion"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { maxLength, required } from "@/lib/forms/messages"
import { useGuardarPuesto, usePersonasQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { PuestoVotacion } from "@/features/comunicaciones/procesos/api/procesos"

const FORM_ID = "form-puesto-votacion"

const schema = z
  .object({
    nombre: z.string().trim().min(1, required("El nombre")).max(100, maxLength(100, "El nombre")),
    lugar: z.string().trim().min(1, required("El lugar")).max(150, maxLength(150, "El lugar")),
    fecha: z.string().min(1, required("La fecha", { femenino: true })),
    abre: z.string().min(1, required("La hora de apertura", { femenino: true })),
    cierra: z.string().min(1, required("La hora de cierre", { femenino: true })),
    jurados: z.array(z.number()).min(1, "Elija al menos un jurado de votación."),
    equipos: z.string().min(1, required("El número de equipos")).refine((v) => Number(v) >= 1, "Indique al menos un equipo."),
  })
  // `HH:mm` en 24 h: la comparación de texto ordena igual que la hora.
  .refine((v) => !v.abre || !v.cierra || v.cierra > v.abre, {
    path: ["cierra"],
    message: "La hora de cierre debe ser posterior a la de apertura.",
  })

/**
 * M.4.PUE.2 «Puesto de votación»: crea o edita un puesto de la elección. Los jurados son funcionarios del
 * establecimiento; el servidor rechaza a quien sea candidato de la elección (Regla 7) con un mensaje que se
 * muestra tal cual en el banner del diálogo.
 */
export function DialogoPuesto({ eleccion, puesto, onCerrar, onHecho }: {
  eleccion: number
  puesto?: PuestoVotacion
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const guardar = useGuardarPuesto()
  const funcionarios = usePersonasQuery("FUNCIONARIOS")
  const [error, setError] = useState<string | null>(null)
  const [descartar, setDescartar] = useState(false)
  // Los jurados ya guardados siguen visibles aunque hoy no estén en la lista de funcionarios.
  const opciones = [
    ...(funcionarios.data ?? []).map((p) => ({ id: p.id, nombre: p.nombre })),
    ...(puesto?.jurados ?? []).filter((j) => !(funcionarios.data ?? []).some((p) => p.id === j.id)),
  ]
  const form = useAppForm({
    defaultValues: {
      nombre: puesto?.nombre ?? "",
      lugar: puesto?.lugar ?? "",
      fecha: puesto?.fecha ?? "",
      abre: puesto?.abre ?? "",
      cierra: puesto?.cierra ?? "",
      jurados: (puesto?.jurados ?? []).map((j) => j.id),
      equipos: puesto ? String(puesto.equipos) : "",
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      guardar.mutate(
        {
          eleccion,
          puesto: puesto?.id,
          datos: {
            NOMBRE: value.nombre.trim(),
            LUGAR: value.lugar.trim(),
            FECHA: value.fecha,
            ABRE: value.abre,
            CIERRA: value.cierra,
            EQUIPOS: Number(value.equipos),
            JURADOS: value.jurados,
          },
        },
        {
          onSuccess: () => onHecho(puesto ? "Puesto de votación actualizado." : "Puesto de votación creado."),
          onError: (e) => setError(getErrorMessage(e)),
        },
      )
    },
  })
  const cerrar = () => {
    if (guardar.isPending) return
    if (form.state.isDirty) setDescartar(true)
    else onCerrar()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Puesto de votación</DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <form
          id={FORM_ID}
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(ev) => {
            ev.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="nombre">
            {(f) => <f.TextField label="Nombre" required maxLength={100} />}
          </form.AppField>
          <form.AppField name="lugar">
            {(f) => <f.TextField label="Lugar" required maxLength={150} />}
          </form.AppField>
          <form.AppField name="fecha">
            {(f) => <f.DateField label="Fecha" required />}
          </form.AppField>
          <div className="grid grid-cols-2 gap-4">
            <form.AppField name="abre">
              {(f) => <f.TimeField label="Abre" required />}
            </form.AppField>
            <form.AppField name="cierra">
              {(f) => <f.TimeField label="Cierra" required />}
            </form.AppField>
          </div>
          <form.Field name="jurados">
            {(field) => (
              <form.Subscribe selector={(s) => s.submissionAttempts}>
                {(intentos) => {
                  const invalido = isFieldInvalid(field, intentos)
                  const seleccion = opciones.filter((o) => field.state.value.includes(o.id))
                  return (
                    <Field variant="outlined" data-invalid={invalido} className="sm:col-span-2">
                      <FieldLabel htmlFor="puesto-jurados">
                        Jurado de votación<span data-required-mark="">*</span>
                      </FieldLabel>
                      <ComboboxField<number, true>
                        multiple
                        value={field.state.value}
                        onValueChange={(v) => field.handleChange(v ?? [])}
                        disabled={guardar.isPending}
                      >
                        <ComboboxFieldTrigger id="puesto-jurados" aria-invalid={invalido} onBlur={field.handleBlur}>
                          <ComboboxFieldValue placeholder="Seleccione">
                            {(ids: number[]) =>
                              ids.length === 0 ? (
                                "Seleccione"
                              ) : (
                                <ChipsSeleccion
                                  elementos={seleccion.map((j) => ({ id: j.id, label: j.nombre }))}
                                  onQuitar={(id) => field.handleChange(ids.filter((x) => x !== id))}
                                />
                              )
                            }
                          </ComboboxFieldValue>
                        </ComboboxFieldTrigger>
                        <ComboboxFieldContent>
                          {opciones.map((o) => (
                            <ComboboxFieldItem key={o.id} value={o.id} title={o.nombre}>
                              {o.nombre}
                            </ComboboxFieldItem>
                          ))}
                        </ComboboxFieldContent>
                      </ComboboxField>
                      {invalido && <FieldError errors={toFieldErrors(field.state.meta.errors)} />}
                    </Field>
                  )
                }}
              </form.Subscribe>
            )}
          </form.Field>
          <form.AppField name="equipos">
            {(f) => <f.NumberField label="Equipos" required maxDigits={3} />}
          </form.AppField>
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={guardar.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} disabled={guardar.isPending}>Guardar</Button>
          </div>
        </DialogFooter>
      </DialogContent>
      <ConfirmDiscardDialog open={descartar} onOpenChange={setDescartar} onConfirm={onCerrar} />
    </Dialog>
  )
}
