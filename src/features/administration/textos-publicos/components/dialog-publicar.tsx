import { useState } from "react"
import { z } from "zod"

import { MarcoOpciones } from "@/components/marco-opciones"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MegaphoneIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Switch } from "@/components/ui/switch"
import { getErrorMessage } from "@/lib/api-client"
import { parseDateValue } from "@/lib/date-value"
import { useAppForm } from "@/lib/forms"
import { required } from "@/lib/forms/messages"

import { usePublicarVersion } from "@/features/administration/textos-publicos/api/queries"
import { TEXTO_LABELS, type VersionTexto } from "@/features/administration/textos-publicos/api/types"
import { fechaCorta, hoyIso } from "@/features/administration/textos-publicos/lib/texto"

const schema = z.object({
  vigenteDesde: z
    .string()
    .min(1, required("La fecha desde la que rige", { femenino: true }))
    .refine((f) => f >= hoyIso(), "Debe ser hoy o una fecha futura."),
  requiereAceptacion: z.boolean(),
})

/**
 * S.13.TXT.3: publicar un borrador. Pide desde cuándo rige (hoy o futura) y si exige que las personas acepten la
 * versión nueva (Regla 39; por defecto No). Al llegar la fecha la vigente pasa a Anterior.
 */
export function DialogPublicar({
  borrador,
  vigente,
  onClose,
  onPublicada,
}: {
  borrador: VersionTexto
  vigente: VersionTexto | undefined
  onClose: () => void
  onPublicada: (v: VersionTexto) => void
}) {
  const [notice, setNotice] = useState<Notice | null>(null)
  const publicar = usePublicarVersion()
  const form = useAppForm({
    defaultValues: { vigenteDesde: hoyIso(), requiereAceptacion: false },
    validators: { onChange: schema, onSubmit: schema },
    onSubmit: async ({ value }) => {
      try {
        onPublicada(await publicar.mutateAsync({ id: borrador.pkVersion, ...value }))
      } catch (err) {
        setNotice({ id: Date.now(), message: getErrorMessage(err) })
      }
    },
  })

  return (
    <Dialog open onOpenChange={(open) => !open && !publicar.isPending && onClose()}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            Publicar la versión {borrador.version} · {TEXTO_LABELS[borrador.texto]}
          </DialogTitle>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        <form
          id="publicar-version"
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.AppField name="vigenteDesde">
            {(f) => (
              <f.DateField label="Vigente desde" required minDate={parseDateValue(hoyIso())} description="Hoy o una fecha futura." />
            )}
          </form.AppField>
          <form.Field name="requiereAceptacion">
            {(f) => (
              <MarcoOpciones
                id="publicar-aceptacion"
                label="Requiere nueva aceptación"
                required
                descripcion="Con Sí, cada persona debe aceptar esta versión al iniciar sesión."
              >
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    size="sm"
                    round
                    aria-labelledby="publicar-aceptacion-label"
                    checked={f.state.value}
                    onCheckedChange={(v) => f.handleChange(v)}
                  />
                  <span className="text-muted-foreground">{f.state.value ? "Sí" : "No"}</span>
                </label>
              </MarcoOpciones>
            )}
          </form.Field>
          <form.Subscribe selector={(s) => s.values.vigenteDesde}>
            {(fecha) => (
              <p className="rounded-md bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
                {vigente
                  ? `La versión ${vigente.version} pasará a Anterior el ${fechaCorta(fecha || hoyIso())}. `
                  : ""}
                Una versión publicada no se modifica ni se elimina.
              </p>
            )}
          </form.Subscribe>
        </form>
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" onClick={onClose} disabled={publicar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button color="primary" type="submit" form="publicar-version" disabled={publicar.isPending}>
            {publicar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <MegaphoneIcon data-icon="inline-start" />
            )}
            Publicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
