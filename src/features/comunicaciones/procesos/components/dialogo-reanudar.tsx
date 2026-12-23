import { useState } from "react"
import { z } from "zod"

import { CampoArchivo } from "@/components/campo-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { InfoIcon, LockIcon, PlayCircleIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { fileTooLarge, invalidFileType, maxLength, required } from "@/lib/forms/messages"
import { aIso, useProcesoQuery, useReanudarEleccion } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso } from "@/features/comunicaciones/procesos/api/procesos"

const FORM_ID = "form-reanudar-eleccion"
const MAX_MB = 10
const EXTENSIONES = ["pdf", "doc", "docx", "jpg", "jpeg", "png"]

const schema = z.object({
  eleccion: z.number().min(1, required("La elección", { femenino: true })),
  // Solo si hay prórroga (9.9): vacío = conserva el cierre vigente. El backend vuelve a validar que sea futuro.
  nuevoCierre: z.string().refine((v) => !v || new Date(v).getTime() > Date.now(), "El nuevo cierre debe ser posterior a la hora actual."),
  motivo: z.string().trim().min(1, "Escriba el motivo de la reanudación.").max(500, maxLength(500, "El motivo")),
  soporte: z
    .custom<File | null>()
    .refine((f) => f == null || EXTENSIONES.includes(f.name.split(".").pop()?.toLowerCase() ?? ""), invalidFileType("PDF, DOC, DOCX, JPG o PNG"))
    .superRefine((f, ctx) => {
      if (f && f.size > MAX_MB * 1024 * 1024) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_MB, f.size) })
    }),
})

/**
 * M.4.LIS.4: reanudar una elección Suspendida. Conserva votos y padrón (solo se muestra cuántos hay, nunca
 * por quién). Nuevo cierre solo se llena si hay prórroga: el backend lo fija y lo anuncia a los habilitados
 * en el aviso de reanudación. Soporte opcional, por file-service.
 */
export function DialogoReanudar({ procesoId, eleccionId, onCerrar, onHecho }: {
  procesoId: number
  eleccionId?: number
  onCerrar: () => void
  onHecho: () => void
}) {
  const q = useProcesoQuery(procesoId)
  if (q.isPending || q.isError) {
    return (
      <Dialog open onOpenChange={(o) => !o && onCerrar()}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle>Reanudar elección</DialogTitle></DialogHeader>
          {q.isPending ? <Spinner /> : <p className="text-sm text-red">{getErrorMessage(q.error)}</p>}
        </DialogContent>
      </Dialog>
    )
  }
  const elecciones = q.data.elecciones.filter((e) => e.condicion === "SUSPENDIDA" || e.id === eleccionId)
  return <Formulario nombre={q.data.nombre} elecciones={elecciones} eleccionId={eleccionId} onCerrar={onCerrar} onHecho={onHecho} />
}

function Formulario({ nombre, elecciones, eleccionId, onCerrar, onHecho }: {
  nombre: string
  elecciones: EleccionProceso[]
  eleccionId?: number
  onCerrar: () => void
  onHecho: () => void
}) {
  const reanudar = useReanudarEleccion()
  const [error, setError] = useState<string | null>(null)
  const form = useAppForm({
    defaultValues: {
      eleccion: eleccionId ?? (elecciones.length === 1 ? elecciones[0].id : 0),
      nuevoCierre: "",
      motivo: "",
      soporte: null as File | null,
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      reanudar.mutate(
        { eleccion: value.eleccion, motivo: value.motivo.trim(), soporte: value.soporte, nuevoCierre: aIso(value.nuevoCierre) },
        { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) },
      )
    },
  })
  const cerrar = () => !reanudar.isPending && onCerrar()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <InfoIcon className="size-5 shrink-0 text-blue" />
            Reanudar elección: {nombre}
          </DialogTitle>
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
          <form.AppField name="eleccion">
            {(f) => (
              <f.SelectField label="Elección" required emptyValue={0} options={elecciones.map((e) => ({ value: e.id, label: e.nombre }))} />
            )}
          </form.AppField>
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="nuevoCierre">
              {(f) => (
                <form.Subscribe selector={(s) => s.submissionAttempts}>
                  {(intentos) => {
                    const msg = isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined
                    return (
                      <Field variant="outlined" data-invalid={msg ? true : undefined}>
                        <FieldLabel htmlFor="reanudar-cierre">Nuevo cierre</FieldLabel>
                        <Input placeholder="Agregar"
                          id="reanudar-cierre"
                          type="datetime-local"
                          value={f.state.value}
                          aria-invalid={msg ? true : undefined}
                          onChange={(e) => f.handleChange(e.target.value)}
                          onBlur={f.handleBlur}
                          disabled={reanudar.isPending}
                        />
                        <p className={msg ? "text-xs text-red" : "text-xs text-muted-foreground"}>
                          {msg ?? "Solo si hay prórroga; se anuncia a los habilitados."}
                        </p>
                      </Field>
                    )
                  }}
                </form.Subscribe>
              )}
            </form.Field>
            <form.Subscribe selector={(s) => s.values.eleccion}>
              {(id) => (
                <Field variant="outlined">
                  <FieldLabel htmlFor="reanudar-votos">Votos conservados</FieldLabel>
                  <div className="relative">
                    <Input placeholder="Agregar" id="reanudar-votos" readOnly disabled value={String(elecciones.find((x) => x.id === id)?.votosRecibidos ?? "")} />
                    <LockIcon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  </div>
                </Field>
              )}
            </form.Subscribe>
          </div>
          <form.AppField name="motivo">
            {(f) => <f.TextareaField label="Motivo" required maxLength={500} placeholder="Agregar" />}
          </form.AppField>
          <form.Field name="soporte">
            {(f) => (
              <form.Subscribe selector={(s) => s.submissionAttempts}>
                {(intentos) => (
                  <CampoArchivo
                    id="reanudar-soporte"
                    label="Soporte"
                    archivo={f.state.value}
                    onChange={(a) => f.handleChange(a)}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    maxMb={MAX_MB}
                    descripcion={`PDF, DOC, DOCX, JPG o PNG; máximo ${MAX_MB} MB.`}
                    error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                    disabled={reanudar.isPending}
                  />
                )}
              </form.Subscribe>
            )}
          </form.Field>
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={reanudar.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} disabled={reanudar.isPending}>
              <PlayCircleIcon data-icon="inline-start" />Reanudar elección
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
