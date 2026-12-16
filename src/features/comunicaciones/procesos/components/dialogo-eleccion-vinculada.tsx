import { useState } from "react"
import { z } from "zod"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { LockIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { maxLength, required } from "@/lib/forms/messages"
import { SelectorChips } from "@/features/comunicaciones/chat/components/selector-chips"
import { useAccionProceso, useCandidaturasQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso } from "@/features/comunicaciones/procesos/api/procesos"

const FORM_ID = "form-eleccion-vinculada"
// Largo de tproceso_eleccion.nombre (V580).
const MAX_NOMBRE = 100

type Candidatura = { id: number; nombre: string }

const schema = z
  .object({
    nombre: z.string().trim().min(1, required("El nombre")).max(MAX_NOMBRE, maxLength(MAX_NOMBRE, "El nombre")),
    candidaturas: z.array(z.number()).min(1, "Elija al menos una candidatura."),
    apertura: z.string().min(1, required("La apertura", { femenino: true })),
    horaApertura: z.string().min(1, required("La hora de apertura", { femenino: true })),
    cierre: z.string().min(1, required("El cierre")),
    horaCierre: z.string().min(1, required("La hora de cierre", { femenino: true })),
  })
  .superRefine((v, ctx) => {
    if (!v.apertura || !v.horaApertura || !v.cierre || !v.horaCierre) return
    // Mismo formato "yyyy-MM-ddTHH:mm": la comparación de texto es cronológica.
    if (`${v.cierre}T${v.horaCierre}` <= `${v.apertura}T${v.horaApertura}`) {
      ctx.addIssue({ code: "custom", path: ["horaCierre"], message: "El cierre debe ser posterior a la apertura." })
    }
  })

/** «— segunda vuelta» o «— nueva votación», según el mecanismo de desempate publicado. */
function sufijo(mecanismo: string) {
  return mecanismo === "SEGUNDA_VUELTA" ? "segunda vuelta" : "nueva votación"
}

function nombrePorDefecto(nombre: string, mecanismo: string) {
  const cola = ` — ${sufijo(mecanismo)}`
  return `${nombre.slice(0, MAX_NOMBRE - cola.length)}${cola}`
}

function fechaDia(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Bogota" })
}

/**
 * M.4.ESC.2 Crear la elección vinculada (Informe 9.8): desde una elección cerrada o anulada, con nombre,
 * las candidaturas habilitadas que pasan y la votación fechada. Hereda reglamento, método, reglas y el
 * padrón aprobado (Regla 51); nace en preparación y no traslada votos. Apertura y cierre viajan como
 * "yyyy-MM-ddTHH:mm" sin zona: el backend los lee en hora de Colombia.
 */
export function DialogoEleccionVinculada({ e, onCerrar, onHecho }: {
  e: EleccionProceso
  onCerrar: () => void
  onHecho: () => void
}) {
  const q = useCandidaturasQuery(e.id)
  if (q.isPending || q.isError) {
    return (
      <Dialog open onOpenChange={(o) => !o && onCerrar()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>Crear elección vinculada</DialogTitle></DialogHeader>
          {q.isPending ? <Spinner /> : <p className="text-sm text-red">{getErrorMessage(q.error)}</p>}
        </DialogContent>
      </Dialog>
    )
  }
  return <Formulario e={e} candidaturas={q.data ?? []} onCerrar={onCerrar} onHecho={onHecho} />
}

function SoloLectura({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} readOnly disabled value={value} className="pr-9" />
        <LockIcon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </div>
    </Field>
  )
}

function Formulario({ e, candidaturas, onCerrar, onHecho }: {
  e: EleccionProceso
  candidaturas: Candidatura[]
  onCerrar: () => void
  onHecho: () => void
}) {
  const m = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  const form = useAppForm({
    defaultValues: {
      nombre: nombrePorDefecto(e.nombre, e.mecanismoEmpate),
      candidaturas: candidaturas.map((c) => c.id),
      apertura: "",
      horaApertura: "",
      cierre: "",
      horaCierre: "",
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      m.mutate(
        {
          ruta: `/elecciones/${e.id}/vinculada`,
          cuerpo: {
            NOMBRE: value.nombre.trim(),
            CANDIDATURAS: value.candidaturas,
            APERTURA: `${value.apertura}T${value.horaApertura}`,
            CIERRE: `${value.cierre}T${value.horaCierre}`,
          },
        },
        { onSuccess: onHecho, onError: (x) => setError(getErrorMessage(x)) },
      )
    },
  })
  const cerrar = () => !m.isPending && onCerrar()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Crear elección vinculada</DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <form
          id={FORM_ID}
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <SoloLectura id="vinculada-anterior" label="Elección anterior" value={`${e.nombre} · cerrada ${fechaDia(e.votacionCierre)}`} />
            <SoloLectura id="vinculada-mecanismo" label="Mecanismo publicado" value={e.mecanismoEmpate === "SEGUNDA_VUELTA" ? "Segunda vuelta" : "Nueva votación"} />
          </div>
          <form.AppField name="nombre">
            {(f) => <f.TextField label="Nombre" required maxLength={MAX_NOMBRE} disabled={m.isPending} />}
          </form.AppField>
          <form.Field name="candidaturas">
            {(f) => (
              <form.Subscribe selector={(s) => s.submissionAttempts}>
                {(intentos) => {
                  const invalido = isFieldInvalid(f, intentos)
                  return (
                    <Field variant="outlined" data-invalid={invalido || undefined}>
                      <FieldLabel>Candidaturas<span className="text-red">*</span></FieldLabel>
                      <SelectorChips
                        items={candidaturas}
                        value={candidaturas.filter((c) => f.state.value.includes(c.id))}
                        onChange={(v) => {
                          f.handleChange(v.map((c) => c.id))
                          f.handleBlur()
                        }}
                        getId={(c) => c.id}
                        getLabel={(c) => c.nombre}
                        ariaLabel="Candidaturas"
                        placeholder="Seleccione"
                        vacio="No hay candidaturas habilitadas."
                        invalido={invalido}
                        conFlecha
                      />
                      {invalido && <FieldError errors={toFieldErrors(f.state.meta.errors)} />}
                    </Field>
                  )
                }}
              </form.Subscribe>
            )}
          </form.Field>
          <div className="grid gap-4 sm:grid-cols-4">
            <form.AppField name="apertura">
              {(f) => <f.DateField label="Apertura" required disabled={m.isPending} />}
            </form.AppField>
            <form.AppField name="horaApertura">
              {(f) => <f.TimeField label="Hora de apertura" required disabled={m.isPending} />}
            </form.AppField>
            <form.AppField name="cierre">
              {(f) => <f.DateField label="Cierre" required disabled={m.isPending} />}
            </form.AppField>
            <form.AppField name="horaCierre">
              {(f) => <f.TimeField label="Hora de cierre" required disabled={m.isPending} />}
            </form.AppField>
          </div>
          <SoloLectura id="vinculada-padron" label="Padrón" value="El de la elección anterior (versión aprobada)" />
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={m.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} disabled={m.isPending}>
              {m.isPending && <Spinner data-icon="inline-start" />}Crear elección vinculada
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
