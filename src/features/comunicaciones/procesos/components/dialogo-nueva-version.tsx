import { z } from "zod"

import { CampoArchivo } from "@/components/campo-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { InfoIcon, PaperPlaneTiltIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { fileTooLarge, maxLength, required } from "@/lib/forms/messages"
import { useDestinatariosVersionQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { Proceso } from "@/features/comunicaciones/procesos/api/procesos"
import type { CambioVersion } from "@/features/comunicaciones/procesos/lib/comparar-version"

const FORM_ID = "form-nueva-version"
/** Mismo límite y formatos que el reglamento del proceso (Guía 9.2). */
const MAX_ARCHIVO_MB = 10

const schema = z.object({
  motivo: z.string().trim().min(1, required("El motivo")).max(500, maxLength(500, "El motivo")),
  reglamento: z
    .custom<File | null>()
    .refine((f) => f != null, required("El reglamento actualizado"))
    .superRefine((f, ctx) => {
      if (f && f.size > MAX_ARCHIVO_MB * 1024 * 1024) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_ARCHIVO_MB, f.size) })
    }),
})

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/**
 * M.4.PRO.3 «Nueva versión de la convocatoria»: aparece al guardar un cambio de fechas o reglas (del proceso
 * o de una elección) con la convocatoria publicada. Compara versión N con N+1, pide motivo y el reglamento
 * actualizado y dice a cuántas personas se avisará (conteo del backend, la misma cuenta del aviso). La versión
 * anterior se conserva en el servidor (con su reglamento).
 *
 * M.4.PRO.3a: si alguna elección afectada ya inició la decisión, lo informa; el servidor bloquea cambios de
 * candidaturas, padrón, criterios y método (Regla 37).
 */
export function DialogoNuevaVersion({ proceso, cambios, enDecision, pendiente, error, onCerrarError, onCancelar, onPublicar }: {
  proceso: Proceso
  cambios: CambioVersion[]
  /** Nombres de las elecciones afectadas que ya iniciaron la decisión. */
  enDecision: string[]
  pendiente: boolean
  error: string | null
  onCerrarError: () => void
  onCancelar: () => void
  onPublicar: (v: { motivo: string; reglamento: File }) => void
}) {
  const destinatarios = useDestinatariosVersionQuery(proceso.id)
  const siguiente = proceso.version + 1
  const form = useAppForm({
    defaultValues: { motivo: "", reglamento: null as File | null },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => onPublicar({ motivo: value.motivo.trim(), reglamento: value.reglamento as File }),
  })
  const cancelar = () => !pendiente && onCancelar()

  const d = destinatarios.data
  const aviso = destinatarios.isPending
    ? "Calculando a quiénes se avisará…"
    : d
      ? `Se avisará a ${plural(d.habilitados, "persona habilitada", "personas habilitadas")} y a ${plural(d.candidatos, "candidato", "candidatos")}, por la campana y por correo.`
      : "Se avisará a las personas habilitadas y a los candidatos, por la campana y por correo."

  return (
    <Dialog open onOpenChange={(o) => !o && cancelar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 shrink-0 text-yellow" aria-hidden />
            Nueva versión de la convocatoria: {proceso.nombre}
          </DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={onCerrarError} variant="error" notice={{ id: 0, message: error }} />}
        {enDecision.length > 0 && (
          <p className="flex items-start gap-2 rounded-md border border-yellow-stroke bg-yellow-22 p-3 text-sm">
            <WarningIcon className="mt-0.5 size-4 shrink-0 text-yellow" aria-hidden />
            <span>
              La votación ya está abierta en <strong>{enDecision.join(", ")}</strong>. No se pueden cambiar candidaturas,
              padrón, criterios ni método; si hace falta, puede suspender o anular la elección.
            </span>
          </p>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dato</TableHead>
              <TableHead>Versión {proceso.version}</TableHead>
              <TableHead>Versión {siguiente}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cambios.map((c) => (
              <TableRow key={c.dato}>
                <TableCell className="whitespace-normal">{c.dato}</TableCell>
                <TableCell className="whitespace-normal">{c.antes}</TableCell>
                <TableCell className="whitespace-normal font-semibold">{c.despues}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <form
          id={FORM_ID}
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">
            {(f) => <f.TextareaField label="Motivo" required maxLength={500} disabled={pendiente} />}
          </form.AppField>
          <form.Field name="reglamento">
            {(f) => (
              <form.Subscribe selector={(s) => s.submissionAttempts}>
                {(intentos) => (
                  <CampoArchivo
                    id="nueva-version-reglamento"
                    label="Reglamento actualizado"
                    required
                    accept=".pdf,.doc,.docx"
                    maxMb={MAX_ARCHIVO_MB}
                    archivo={f.state.value}
                    onChange={(a) => f.handleChange(a)}
                    descripcion={`PDF, DOC o DOCX; máximo ${MAX_ARCHIVO_MB} MB. La versión ${proceso.version} conserva el reglamento anterior.`}
                    error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                    disabled={pendiente}
                  />
                )}
              </form.Subscribe>
            )}
          </form.Field>
        </form>
        <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 p-3 text-sm">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
          {aviso}
        </p>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={pendiente} onClick={cancelar}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} disabled={pendiente}>
              <PaperPlaneTiltIcon data-icon="inline-start" />
              Publicar versión {siguiente}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
