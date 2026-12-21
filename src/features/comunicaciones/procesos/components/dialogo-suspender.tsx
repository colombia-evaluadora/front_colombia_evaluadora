import { useState } from "react"
import { z } from "zod"

import { CampoArchivo } from "@/components/campo-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PauseCircleIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { fileTooLarge, invalidFileType, maxLength, required } from "@/lib/forms/messages"
import { useProcesoQuery, useSuspenderEleccion } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso } from "@/features/comunicaciones/procesos/api/procesos"

const FORM_ID = "form-suspender-eleccion"
const MAX_MB = 10
const EXTENSIONES = ["pdf", "doc", "docx", "jpg", "jpeg", "png"]

/** Suspendible: condición normal y votación abierta (etapa Decisión) o con votos ya recibidos. */
const esSuspendible = (e: EleccionProceso) => e.condicion === "NORMAL" && (e.etapa === "DECISION" || e.votosRecibidos > 0)

const schema = z.object({
  eleccion: z.number().min(1, required("La elección", { femenino: true })),
  motivo: z.string().trim().min(1, "Escriba el motivo de la suspensión.").max(500, maxLength(500, "El motivo")),
  soporte: z
    .custom<File | null>()
    .refine((f) => f != null, "Adjunte el soporte de la suspensión.")
    .refine((f) => f == null || EXTENSIONES.includes(f.name.split(".").pop()?.toLowerCase() ?? ""), invalidFileType("PDF, DOC, DOCX, JPG o PNG"))
    .superRefine((f, ctx) => {
      if (f && f.size > MAX_MB * 1024 * 1024) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_MB, f.size) })
    }),
})

/**
 * M.4.LIS.3 / LIS.3a: suspender una elección. Se conservan votos y padrón; mientras está suspendida no se
 * consultan resultados parciales, así que solo se informa cuántos votos van (nunca por quién). El soporte
 * va por file-service (`useSuspenderEleccion`). Desde la lista llega sin elección; desde el detalle, con ella.
 */
export function DialogoSuspender({ procesoId, eleccionId, onCerrar, onHecho }: {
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
          <DialogHeader><DialogTitle>Suspender elección</DialogTitle></DialogHeader>
          {q.isPending ? <Spinner /> : <p className="text-sm text-red">{getErrorMessage(q.error)}</p>}
        </DialogContent>
      </Dialog>
    )
  }
  const elecciones = q.data.elecciones.filter((e) => esSuspendible(e) || e.id === eleccionId)
  return <Formulario nombre={q.data.nombre} elecciones={elecciones} eleccionId={eleccionId} onCerrar={onCerrar} onHecho={onHecho} />
}

function Formulario({ nombre, elecciones, eleccionId, onCerrar, onHecho }: {
  nombre: string
  elecciones: EleccionProceso[]
  eleccionId?: number
  onCerrar: () => void
  onHecho: () => void
}) {
  const suspender = useSuspenderEleccion()
  const [error, setError] = useState<string | null>(null)
  const form = useAppForm({
    defaultValues: {
      eleccion: eleccionId ?? (elecciones.length === 1 ? elecciones[0].id : 0),
      motivo: "",
      soporte: null as File | null,
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      suspender.mutate(
        { eleccion: value.eleccion, motivo: value.motivo.trim(), soporte: value.soporte as File },
        { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) },
      )
    },
  })
  const cerrar = () => !suspender.isPending && onCerrar()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 shrink-0 text-orange" />
            Suspender elección: {nombre}
          </DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <form.Subscribe selector={(s) => s.values.eleccion}>
          {(id) => {
            const e = elecciones.find((x) => x.id === id)
            if (!e) return null
            const n = e.votosRecibidos
            return (
              <p className="flex items-start gap-2 rounded-md border border-yellow-stroke bg-yellow-22 p-3 text-sm">
                <WarningIcon className="mt-0.5 size-4 shrink-0 text-yellow" aria-hidden />
                La elección tiene {n} {n === 1 ? "voto recibido" : "votos recibidos"}. Se conservan los votos y el padrón; no se
                consultan resultados parciales.
              </p>
            )
          }}
        </form.Subscribe>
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
              <f.SelectField
                label="Elección"
                required
                emptyValue={0}
                options={elecciones.map((e) => ({ value: e.id, label: e.nombre }))}
              />
            )}
          </form.AppField>
          <form.AppField name="motivo">
            {(f) => <f.TextareaField label="Motivo" required maxLength={500} placeholder="Agregar" />}
          </form.AppField>
          <form.Field name="soporte">
            {(f) => (
              <form.Subscribe selector={(s) => s.submissionAttempts}>
                {(intentos) => (
                  <CampoArchivo
                    id="suspender-soporte"
                    label="Soporte"
                    required
                    archivo={f.state.value}
                    onChange={(a) => f.handleChange(a)}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    maxMb={MAX_MB}
                    descripcion={`PDF, DOC, DOCX, JPG o PNG; máximo ${MAX_MB} MB.`}
                    error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                    disabled={suspender.isPending}
                  />
                )}
              </form.Subscribe>
            )}
          </form.Field>
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={suspender.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} color="primary" disabled={suspender.isPending}>
              <PauseCircleIcon data-icon="inline-start" />Suspender elección
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
