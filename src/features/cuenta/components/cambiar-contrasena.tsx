import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { SeccionPlegable } from "@/components/seccion-plegable"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { CheckIcon, FloppyDiskIcon, KeyIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { passwordRules } from "@/features/auth/api/schema"
import { useCambiarContrasena } from "@/features/cuenta/api/cuenta"

/** Reglas que solo el servidor puede comprobar: se muestran en la lista, sin marcar. */
const REGLAS_SERVIDOR = ["Sin su documento ni su nombre", "Distinta de las 3 últimas"]

/** Mi cuenta › Seguridad › Contraseña (S.8.CTA.1a): «La contraseña no vence.» y «Cambiar contraseña» en diálogo. */
export function SeguridadContrasena({ sinAcordeon = false }: { sinAcordeon?: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const boton = (
    <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setAbierto(true)}>
      <KeyIcon data-icon="inline-start" />
      Cambiar contraseña
    </Button>
  )
  return (
    // Sin la verificación en dos pasos (acudiente, estudiante) es el único bloque: sin acordeón (CLAUDE.md §13).
    <SeccionPlegable variante="tarjeta" titulo="Contraseña" sinAcordeon={sinAcordeon} accion={sinAcordeon ? undefined : boton}>
      {sinAcordeon ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">La contraseña no vence.</p>
          {boton}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">La contraseña no vence.</p>
      )}
      {abierto ? <DialogCambiarContrasena onClose={() => setAbierto(false)} /> : null}
    </SeccionPlegable>
  )
}

/** S.8.PAS.1: contraseña actual, la nueva con sus reglas a la vista y la confirmación. */
function DialogCambiarContrasena({ onClose }: { onClose: () => void }) {
  const { notify } = useNotify()
  const cambiar = useCambiarContrasena()
  const [actual, setActual] = useState("")
  const [nueva, setNueva] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [intento, setIntento] = useState(false)

  const fallas = passwordRules.filter((r) => !r.test(nueva))
  const noCoinciden = confirmar.length > 0 && confirmar !== nueva
  const errores = {
    actual: !actual ? "Escriba su contraseña actual." : undefined,
    nueva: fallas.length ? fallas[0].message : undefined,
    confirmar: !confirmar ? "Confirme la contraseña nueva." : noCoinciden ? "Las contraseñas no coinciden." : undefined,
  }
  const ver = (k: keyof typeof errores) => (intento ? errores[k] : undefined)
  // Sin nada escrito: Cerrar y Guardar deshabilitado; con algo, Cancelar lo borra (CLAUDE.md §13).
  const hayCambios = Boolean(actual || nueva || confirmar)

  function guardar() {
    setIntento(true)
    if (Object.values(errores).some(Boolean)) return
    cambiar.mutate(
      { actual, nueva },
      {
        onSuccess: () => {
          notify("Se cambió la contraseña. Se cerraron sus demás sesiones y le avisamos por correo.", { variant: "success" })
          onClose()
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !cambiar.isPending && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cambiar contraseña</DialogTitle>
          <DialogDescription>Al guardar se cierran sus demás sesiones abiertas y le avisamos por correo.</DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={cambiar.error} />
        <div className="grid gap-4">
          <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(ver("actual")) || undefined}>
            <FieldLabel htmlFor="pwd-actual">
              Contraseña actual<span data-required-mark="">*</span>
            </FieldLabel>
            <Input id="pwd-actual" size="sm" type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} />
            {ver("actual") ? <FieldError>{ver("actual")}</FieldError> : null}
          </Field>
          <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(ver("nueva")) || undefined}>
            <FieldLabel htmlFor="pwd-nueva">
              Nueva contraseña<span data-required-mark="">*</span>
            </FieldLabel>
            <Input id="pwd-nueva" size="sm" type="password" autoComplete="new-password" maxLength={64} value={nueva} onChange={(e) => setNueva(e.target.value)} />
            {/* Reglas visibles (S.8.PAS.1): se marcan al cumplirse; las del servidor quedan sin marcar. */}
            <ul className="grid gap-1 text-xs" aria-label="Reglas de la contraseña">
              {passwordRules.map((r) => {
                const ok = nueva.length > 0 && r.test(nueva)
                return (
                  <li key={r.label} className={cn("flex items-center gap-1.5", ok ? "text-green" : "text-muted-foreground")}>
                    {ok ? <CheckIcon className="size-3.5" aria-hidden /> : <span aria-hidden className="mx-1 size-1.5 rounded-full bg-current" />}
                    {r.label}
                  </li>
                )
              })}
              {REGLAS_SERVIDOR.map((r) => (
                <li key={r} className="flex items-center gap-1.5 text-muted-foreground">
                  <span aria-hidden className="mx-1 size-1.5 rounded-full bg-current" />
                  {r}
                </li>
              ))}
            </ul>
          </Field>
          <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(ver("confirmar") || noCoinciden) || undefined}>
            <FieldLabel htmlFor="pwd-confirmar">
              Confirmar contraseña<span data-required-mark="">*</span>
            </FieldLabel>
            <Input id="pwd-confirmar" size="sm" type="password" autoComplete="new-password" maxLength={64} value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
            {ver("confirmar") || noCoinciden ? <FieldError>{ver("confirmar") ?? "Las contraseñas no coinciden."}</FieldError> : null}
          </Field>
        </div>
        <DialogFooter>
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button
            type="button"
            variant="outline"
            color="neutral"
            size="sm"
            disabled={cambiar.isPending}
            onClick={() => {
              if (!hayCambios) return onClose()
              setActual("")
              setNueva("")
              setConfirmar("")
              setIntento(false)
            }}
          >
            <XIcon data-icon="inline-start" />
            {hayCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <Button type="button" size="sm" disabled={!hayCambios || cambiar.isPending} onClick={guardar}>
            {cambiar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
            Guardar contraseña
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
