import { useRef, useState } from "react"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { UploadSimpleIcon, XIcon } from "@/components/ui/icons"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { maxLength, required } from "@/lib/forms/messages"
import { useCrearTema, useEquiposQuery } from "@/features/comunicaciones/espacios/api/query/use-foro-equipos-query"

const FORM_ID = "nuevo-tema-foro"
const MAX_TITULO = 150
const MAX_MENSAJE = 2000
const MAX_ARCHIVOS = 3
const MAX_BYTES = 10 * 1024 * 1024
const ACEPTA = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.gif,.webp"
// "0" = Todo el espacio (Sección 5.5); si no, el id del equipo. No "": el select lo toma por vacío.
const TODO_EL_ESPACIO = "0"

const schema = z.object({
  titulo: z.string().trim().min(1, required("El título del tema")).max(MAX_TITULO, maxLength(MAX_TITULO, "El título")),
  mensaje: z.string().trim().min(1, required("El mensaje")).max(MAX_MENSAJE, maxLength(MAX_MENSAJE, "El mensaje")),
  dirigido: z.string(),
})

/**
 * «Nuevo tema» del foro (Comunicaciones 5.2, prototipo M.3.CHA.4): título (150), mensaje (2 000), hasta 3
 * adjuntos de 10 MB y Dirigido a (Todo el espacio o un equipo). Solo lo abre el docente propietario.
 * Dentro del foro de un equipo el tema va a ese equipo y no se ofrece el selector.
 */
export function NuevoTemaDialog({
  espacioId,
  equipo,
  onClose,
}: {
  espacioId: number
  equipo: number | null
  onClose: () => void
}) {
  const { notify } = useNotify()
  const crear = useCrearTema(espacioId, equipo)
  const equipos = useEquiposQuery(espacioId, equipo == null).data ?? []
  const [archivos, setArchivos] = useState<File[]>([])
  const archivoRef = useRef<HTMLInputElement>(null)

  const form = useAppForm({
    defaultValues: { titulo: "", mensaje: "", dirigido: TODO_EL_ESPACIO },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const destino = equipo ?? (value.dirigido !== TODO_EL_ESPACIO ? Number(value.dirigido) : null)
      const ok = await crear
        .mutateAsync({ titulo: value.titulo.trim(), texto: value.mensaje.trim(), archivos, equipo: destino })
        .catch(() => null)
      if (!ok) return
      notify("Tema publicado.")
      onClose()
    },
  })

  const agregar = (lista: FileList | null) => {
    const nuevos = [...archivos, ...Array.from(lista ?? [])]
    if (nuevos.length > MAX_ARCHIVOS) return notify(`Puede adjuntar hasta ${MAX_ARCHIVOS} archivos.`, { variant: "error" })
    if (nuevos.some((f) => f.size > MAX_BYTES)) return notify("Cada archivo admite hasta 10 MB.", { variant: "error" })
    setArchivos(nuevos)
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !crear.isPending && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuevo tema</DialogTitle>
          <DialogDescription className="sr-only">
            Los estudiantes responden al tema en un solo nivel. Avisa en la campana a quienes lo siguen o participan.
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner
          error={crear.isError ? crear.error : null}
          fallback={crear.isError ? getErrorMessage(crear.error) : undefined}
        />
        <form
          id={FORM_ID}
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="titulo">
            {(f) => <f.TextField label="Título del tema" required maxLength={MAX_TITULO} showCounter placeholder="Escriba el título" />}
          </form.AppField>
          <form.AppField name="mensaje">
            {(f) => (
              <f.TextareaField label="Mensaje" required maxLength={MAX_MENSAJE} rows={4} placeholder="Escriba el planteamiento del tema" />
            )}
          </form.AppField>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-sm">Adjuntos</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" color="neutral" onClick={() => archivoRef.current?.click()}>
                  <UploadSimpleIcon data-icon="inline-start" />
                  Cargar archivos
                </Button>
                <span className="text-sm text-muted-foreground">
                  {archivos.length} de {MAX_ARCHIVOS} · 10 MB cada uno
                </span>
              </div>
              <input
                ref={archivoRef}
                type="file"
                multiple
                accept={ACEPTA}
                className="hidden"
                onChange={(e) => {
                  agregar(e.target.files)
                  e.target.value = ""
                }}
              />
              {archivos.length > 0 && (
                <ul className="space-y-1 text-sm">
                  {archivos.map((a, i) => (
                    <li key={`${a.name}-${i}`} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate">{a.name}</span>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        color="neutral"
                        aria-label={`Quitar ${a.name}`}
                        onClick={() => setArchivos(archivos.filter((_, j) => j !== i))}
                      >
                        <XIcon />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {equipo == null && (
              <form.AppField name="dirigido">
                {(f) => (
                  <f.SelectField
                    label="Dirigido a"
                    options={[
                      { value: TODO_EL_ESPACIO, label: "Todo el espacio" },
                      ...equipos.map((q) => ({ value: String(q.id), label: q.nombre })),
                    ]}
                  />
                )}
              </form.AppField>
            )}
          </div>
        </form>
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" onClick={onClose} disabled={crear.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={crear.isPending} aria-busy={crear.isPending}>
            Publicar tema
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
