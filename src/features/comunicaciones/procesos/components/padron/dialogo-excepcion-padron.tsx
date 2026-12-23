import { useState } from "react"
import { format } from "date-fns"
import { z } from "zod"

import { DropzoneArchivo } from "@/components/dropzone-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { LockIcon, PersonAddIcon, UserMinusIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { fileTooLarge, invalidFileType, maxLength } from "@/lib/forms/messages"
import { useExcepcionPadron, usePersonasQuery } from "@/features/comunicaciones/procesos/api/procesos"
import { coincidePersona, nombreConCurso } from "@/features/comunicaciones/procesos/components/padron/padron-labels"
import type { EleccionProceso, PersonaPadron } from "@/features/comunicaciones/procesos/api/procesos"

const MAX_MB = 10
const EXTENSIONES = ["pdf", "doc", "docx", "jpg", "jpeg", "png"]

const esquema = (incluir: boolean) => z.object({
  persona: z.number().min(1, "Seleccione a la persona."),
  motivo: z.string().trim().min(1, incluir ? "Escriba el motivo de la inclusión." : "Escriba el motivo de la exclusión.").max(500, maxLength(500, "El motivo")),
  soporte: z
    .custom<File | null>()
    .refine((f) => f != null, "Adjunte el soporte.")
    .refine((f) => f == null || EXTENSIONES.includes(f.name.split(".").pop()?.toLowerCase() ?? ""), invalidFileType("PDF, DOC, DOCX, JPG o PNG"))
    .superRefine((f, ctx) => {
      if (f && f.size > MAX_MB * 1024 * 1024) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_MB, f.size) })
    }),
})

interface Opcion { value: number; label: string; documento: string | null }

/**
 * M.4.PAD.2 / PAD.2a (incluir) y exclusión del padrón preliminar: persona, motivo (500) y soporte (un
 * archivo, file-service) obligatorios; responsable (usuario actual) y fecha (hoy) solo lectura, los fija el
 * servidor. La persona incluida queda con la regla «Inclusión excepcional»; la excluida, «Excluida» con su motivo.
 */
export function DialogoExcepcionPadron({ eleccion: e, accion, persona, enPadron, onCerrar, onHecho }: {
  eleccion: EleccionProceso
  accion: "INCLUIR" | "EXCLUIR"
  /** Al excluir, la persona de la fila. */
  persona?: PersonaPadron
  /** Habilitados: no se ofrecen al incluir. */
  enPadron: number[]
  onCerrar: () => void
  onHecho: (mensaje: string) => void
}) {
  const incluir = accion === "INCLUIR"
  const usuario = useUser()
  const estudiantes = usePersonasQuery("ESTUDIANTES", incluir)
  const acudientes = usePersonasQuery("ACUDIENTES", incluir)
  const funcionarios = usePersonasQuery("FUNCIONARIOS", incluir)
  const vistos = new Set<number>()
  const opciones: Opcion[] = [...(estudiantes.data ?? []), ...(acudientes.data ?? []), ...(funcionarios.data ?? [])]
    .filter((p) => !enPadron.includes(p.id) && !vistos.has(p.id) && vistos.add(p.id))
    .map((p) => ({ value: p.id, label: nombreConCurso(p), documento: p.documento ?? null }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"))
  const cargando = incluir && (estudiantes.isPending || acudientes.isPending || funcionarios.isPending)

  const mutacion = useExcepcionPadron()
  const [error, setError] = useState<string | null>(null)
  const form = useAppForm({
    defaultValues: { persona: persona?.usuario ?? 0, motivo: "", soporte: null as File | null },
    validators: { onSubmit: esquema(incluir) },
    onSubmit: ({ value }) => {
      setError(null)
      mutacion.mutate(
        { eleccion: e.id, usuario: value.persona, accion, motivo: value.motivo.trim(), soporte: value.soporte as File },
        {
          onSuccess: () => onHecho(incluir ? "Persona incluida en el padrón." : "Persona excluida del padrón."),
          onError: (x) => setError(getErrorMessage(x)),
        },
      )
    },
  })
  const formId = `form-padron-${accion.toLowerCase()}`
  const cerrar = () => !mutacion.isPending && onCerrar()
  const soloLectura = (id: string, label: string, valor: string) => (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} readOnly disabled value={valor} />
        <LockIcon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </div>
    </Field>
  )

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          {incluir ? (
            <DialogTitle>Incluir en el padrón: {e.nombre}</DialogTitle>
          ) : (
            // M.4.PAD.4: el título nombra a la persona, con el aviso amarillo.
            <DialogTitle className="flex items-center gap-2">
              <WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />
              Excluir del padrón: {persona ? nombreConCurso(persona) : ""}
            </DialogTitle>
          )}
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <form
          id={formId}
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault()
            void form.handleSubmit()
          }}
        >
          {incluir ? (
            <form.Field name="persona">
              {(f) => (
                <form.Subscribe selector={(s) => s.submissionAttempts}>
                  {(intentos) => {
                    const invalido = isFieldInvalid(f, intentos)
                    const elegida = opciones.find((o) => o.value === f.state.value) ?? null
                    return (
                      <Field variant="outlined" data-invalid={invalido || undefined}>
                        <FieldLabel htmlFor="padron-persona">
                          Persona<span className="text-red">*</span>
                        </FieldLabel>
                        <Combobox
                          items={opciones}
                          value={elegida}
                          itemToStringLabel={(o: Opcion) => o.label}
                          isItemEqualToValue={(a: Opcion, b: Opcion) => a.value === b.value}
                          filter={(o: Opcion, q: string) => coincidePersona({ nombre: o.label, documento: o.documento }, q)}
                          onValueChange={(o) => f.handleChange((o as Opcion | null)?.value ?? 0)}
                          disabled={mutacion.isPending}
                        >
                          <ComboboxInput id="padron-persona" placeholder={cargando ? "Cargando…" : "Buscar por nombre o documento"} aria-invalid={invalido || undefined} />
                          <ComboboxContent>
                            <ComboboxEmpty>Ninguna persona coincide.</ComboboxEmpty>
                            <ComboboxList>
                              {(o: Opcion) => (
                                <ComboboxItem key={o.value} value={o}>
                                  <span className="flex flex-col">
                                    <span>{o.label}</span>
                                    {o.documento && <span className="text-xs text-muted-foreground">{o.documento}</span>}
                                  </span>
                                </ComboboxItem>
                              )}
                            </ComboboxList>
                          </ComboboxContent>
                        </Combobox>
                        {invalido && <FieldError errors={toFieldErrors(f.state.meta.errors)} />}
                      </Field>
                    )
                  }}
                </form.Subscribe>
              )}
            </form.Field>
          ) : (
            soloLectura("padron-persona", "Persona", persona ? nombreConCurso(persona) : "")
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {soloLectura("padron-responsable", "Responsable", usuario.data?.name ?? "")}
            {soloLectura("padron-fecha", "Fecha", format(new Date(), "dd/MM/yyyy"))}
          </div>
          <form.AppField name="motivo">
            {(f) => <f.TextareaField label="Motivo" required maxLength={500} placeholder="Agregar" />}
          </form.AppField>
          <form.Field name="soporte">
            {(f) => (
              <form.Subscribe selector={(s) => s.submissionAttempts}>
                {(intentos) => (
                  <DropzoneArchivo
                    id="padron-soporte"
                    label="Soporte"
                    required
                    archivo={f.state.value}
                    onChange={(a) => f.handleChange(a)}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    descripcion={`PDF, DOC, DOCX, JPG o PNG · un archivo · ${MAX_MB} MB`}
                    error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                    disabled={mutacion.isPending}
                  />
                )}
              </form.Subscribe>
            )}
          </form.Field>
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={mutacion.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
            {incluir ? (
              <Button type="submit" form={formId} disabled={mutacion.isPending}>
                <PersonAddIcon data-icon="inline-start" />Incluir en el padrón
              </Button>
            ) : (
              <Button type="submit" form={formId} color="destructive" disabled={mutacion.isPending}>
                <UserMinusIcon data-icon="inline-start" />Excluir del padrón
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
