import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { z } from "zod"

import { CampoArchivo } from "@/components/campo-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ProhibitIcon, TrashIcon, XCircleIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { fileTooLarge, invalidFileType, maxLength, required } from "@/lib/forms/messages"
import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { useAnularEleccion, useProcesoQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso } from "@/features/comunicaciones/procesos/api/procesos"

const FORM_ID = "form-anular-eleccion"
const MAX_MB = 10
const EXTENSIONES = ["pdf", "doc", "docx", "jpg", "jpeg", "png"]

/** Anulable: publicada (no en Preparación) y no anulada. */
const esAnulable = (e: EleccionProceso) => e.condicion !== "ANULADA" && e.etapa !== "PREPARACION"

const schema = z.object({
  eleccion: z.number().min(1, required("La elección", { femenino: true })),
  origen: z.number().min(1, required("El origen")),
  motivo: z.string().trim().min(1, "Escriba el motivo de la anulación.").max(500, maxLength(500, "El motivo")),
  soporte: z
    .custom<File | null>()
    .refine((f) => f != null, "Adjunte el soporte de la anulación.")
    .refine((f) => f == null || EXTENSIONES.includes(f.name.split(".").pop()?.toLowerCase() ?? ""), invalidFileType("PDF, DOC, DOCX, JPG o PNG"))
    .superRefine((f, ctx) => {
      if (f && f.size > MAX_MB * 1024 * 1024) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_MB, f.size) })
    }),
})

/**
 * M.4.LIS.5: anular una elección. La decide el Administrador del establecimiento (el backend lo exige), a
 * solicitud del Administrador del proceso o por una reclamación resuelta: Origen sale de la Lista de Valores
 * ORIGEN_ANULACION_ELECCION. No se revierte; conserva proceso, votos e historial. Soporte por file-service.
 */
export function DialogoAnular({ procesoId, eleccionId, onCerrar, onHecho }: {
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
          <DialogHeader><DialogTitle>Anular elección</DialogTitle></DialogHeader>
          {q.isPending ? <Spinner /> : <p className="text-sm text-red">{getErrorMessage(q.error)}</p>}
        </DialogContent>
      </Dialog>
    )
  }
  const elecciones = q.data.elecciones.filter((e) => esAnulable(e) || e.id === eleccionId)
  return <Formulario nombre={q.data.nombre} elecciones={elecciones} eleccionId={eleccionId} onCerrar={onCerrar} onHecho={onHecho} />
}

function Formulario({ nombre, elecciones, eleccionId, onCerrar, onHecho }: {
  nombre: string
  elecciones: EleccionProceso[]
  eleccionId?: number
  onCerrar: () => void
  onHecho: () => void
}) {
  const anular = useAnularEleccion()
  const origenes = useQuery(selectCategoryQueryOptions("ORIGEN_ANULACION_ELECCION"))
  const [error, setError] = useState<string | null>(null)
  const form = useAppForm({
    defaultValues: {
      eleccion: eleccionId ?? (elecciones.length === 1 ? elecciones[0].id : 0),
      origen: 0,
      motivo: "",
      soporte: null as File | null,
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      anular.mutate(
        { eleccion: value.eleccion, motivo: value.motivo.trim(), origen: value.origen, soporte: value.soporte as File },
        { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) },
      )
    },
  })
  const cerrar = () => !anular.isPending && onCerrar()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrashIcon className="size-5 shrink-0 text-red" />
            Anular elección: {nombre}
          </DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <form.Subscribe selector={(s) => s.values.eleccion}>
          {(id) => {
            const e = elecciones.find((x) => x.id === id)
            if (!e) return null
            const n = e.votosRecibidos
            return (
              <p className="flex items-start gap-2 rounded-md border border-red-stroke bg-red-22 p-3 text-sm">
                <XCircleIcon className="mt-0.5 size-4 shrink-0 text-red" aria-hidden />
                La anulación no se revierte. Se conservan el proceso, {n === 1 ? "el voto" : `los ${n} votos`} y el historial.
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
          <form.AppField name="origen">
            {(f) => (
              <f.SelectField
                label="Origen"
                required
                emptyValue={0}
                placeholder={origenes.isPending ? "Cargando…" : "Seleccione"}
                options={(origenes.data ?? []).map((o) => ({ value: o.pk_lista_valor, label: o.nombre }))}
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
                    id="anular-soporte"
                    label="Soporte"
                    required
                    archivo={f.state.value}
                    onChange={(a) => f.handleChange(a)}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    maxMb={MAX_MB}
                    descripcion={`PDF, DOC, DOCX, JPG o PNG; máximo ${MAX_MB} MB.`}
                    error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                    disabled={anular.isPending}
                  />
                )}
              </form.Subscribe>
            )}
          </form.Field>
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={anular.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} color="destructive" disabled={anular.isPending}>
              <ProhibitIcon data-icon="inline-start" />Anular elección
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
