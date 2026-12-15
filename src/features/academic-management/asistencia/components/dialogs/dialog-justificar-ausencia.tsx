import { useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { NoticeBanner, type NoticeVariant } from "@/components/notice/notice-banner"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { maxLength, minLength, required } from "@/lib/forms/messages"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { useAsistenciaJustificarMutation } from "@/features/academic-management/asistencia/api/mutations/use-asistencia-justificar-mutation"
import type { JustificacionLocal } from "@/features/academic-management/asistencia/api/types/asistencia"
import { fechaConDia } from "@/features/academic-management/asistencia/lib/fechas"

const FORM_ID = "form-justificar-ausencia"

const schema = z.object({
  justificacion: z
    .string()
    .trim()
    .min(5, minLength(5, "La explicación"))
    .max(200, maxLength(200, "La explicación")),
  fuente: z.number({ message: required("La fuente", { femenino: true }) }).min(1, required("La fuente", { femenino: true })),
})

interface DialogJustificarAusenciaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  estudiante: string
  /** Estado de la fila («No asistió»), la fecha (`yyyy-MM-dd`) y la sesión («6°A · Geometría») que se justifican. */
  estado?: string
  fecha?: string
  sesion?: string
  /** Registros de la fila (una corrida de bloques se justifica entera). */
  pks: number[]
  justificacion: string | null
  fuente: number | null
  onJustificada: (mensaje: string) => void
  /** Sin registro guardado: no llama al servidor, la justificación viaja al guardar la sesión. */
  onLocal?: (valor: JustificacionLocal) => void
  /** Planilla diaria: guarda y quita con su propio endpoint (PATCH /asistencias/diaria/:ID/justificar). */
  guardar?: (valor: { justificacion: string | null; fuente: number | null }) => Promise<unknown>
}

/**
 * Regla 109: justificar una ausencia o un retraso sin archivo, con una
 * explicación breve y su fuente (p. ej. una llamada del acudiente). No cambia
 * el estado de asistencia; la puede registrar el Responsable de grupo.
 */
export function DialogJustificarAusencia({
  open,
  onOpenChange,
  estudiante,
  estado,
  fecha,
  sesion,
  pks,
  justificacion,
  fuente,
  onJustificada,
  onLocal,
  guardar,
}: DialogJustificarAusenciaProps) {
  const { data: fuentes = [] } = useQuery({
    ...selectCategoryQueryOptions("FUENTE_JUSTIFICACION"),
    enabled: open,
  })
  // Esa fuente es la del aviso del acudiente: la pone el back al aceptarlo, no se elige.
  const opciones = fuentes
    .filter((f) => f.valor !== "AVISO_ACUDIENTE_PORTAL")
    .map((f) => ({ value: f.pk_lista_valor, label: f.nombre }))
  const justificar = useAsistenciaJustificarMutation()
  const noticeIdRef = useRef(0)
  const [notice, setNotice] = useState<{ id: number; message: string; variant: NoticeVariant } | null>(null)

  const form = useAppForm({
    defaultValues: { justificacion: justificacion ?? "", fuente: fuente ?? 0 },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      if (onLocal) {
        onLocal({
          justificacion: value.justificacion.trim(),
          fuente: value.fuente,
          fuenteNombre: opciones.find((o) => o.value === value.fuente)?.label ?? null,
        })
        onOpenChange(false)
        return
      }
      try {
        if (guardar) await guardar({ justificacion: value.justificacion.trim(), fuente: value.fuente })
        else await justificar.mutateAsync({ pks, justificacion: value.justificacion.trim(), fuente: value.fuente })
        onJustificada("Se registró la justificación.")
        onOpenChange(false)
      } catch (error) {
        noticeIdRef.current += 1
        setNotice({ id: noticeIdRef.current, message: getErrorMessage(error), variant: "error" })
      }
    },
  })

  const quitar = async () => {
    if (onLocal) {
      onLocal({ justificacion: null, fuente: null, fuenteNombre: null })
      onOpenChange(false)
      return
    }
    try {
      if (guardar) await guardar({ justificacion: null, fuente: null })
      else await justificar.mutateAsync({ pks, justificacion: null, fuente: null })
      onJustificada("Se quitó la justificación.")
      onOpenChange(false)
    } catch (error) {
      noticeIdRef.current += 1
      setNotice({ id: noticeIdRef.current, message: getErrorMessage(error), variant: "error" })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !justificar.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Justificar sin archivo</DialogTitle>
        </DialogHeader>
        <p className="text-sm">
          {[estudiante, estado, fecha && fechaConDia(fecha)].filter(Boolean).join(" · ")}
          {sesion && ` (${sesion})`}. Cuenta como <b>Justificada</b>, igual que una excusa con archivo.
        </p>

        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant={notice?.variant} autoCloseMs={12000} />

        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="grid gap-5"
        >
          <form.AppField name="justificacion">
            {(f) => (
              <f.TextareaField kind="texto-largo"
                label="Explicación"
                required
                description="De 5 a 200 caracteres."
                maxLength={200}
                placeholder="Explicación breve de la ausencia"
              />
            )}
          </form.AppField>
          <form.AppField name="fuente">
            {(f) => <f.SelectField label="Fuente de la justificación" required options={opciones} emptyValue={0} />}
          </form.AppField>
        </form>

        <DialogFooter>
          <Button variant="outline" color="neutral" size="sm" disabled={justificar.isPending} onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          {justificacion && (
            <Button size="sm" variant="ghost" color="destructive" disabled={justificar.isPending} onClick={quitar}>
              Quitar justificación
            </Button>
          )}
          <Button size="sm" type="submit" color="primary" form={FORM_ID} disabled={justificar.isPending} aria-busy={justificar.isPending}>
            {justificar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <FloppyDiskIcon data-icon="inline-start" />
            )}
            Justificar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
