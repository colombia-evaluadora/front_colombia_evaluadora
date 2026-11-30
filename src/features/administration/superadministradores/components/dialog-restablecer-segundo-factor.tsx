import { useState } from "react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { KeyIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { useRestablecerSegundoFactor } from "@/features/cuenta/api/cuenta"
import type { Superadministrador } from "@/features/administration/superadministradores/api/types/superadministrador"

/** Administración del Sistema §7.1: Restablecer segundo factor de otro Superadministrador, con motivo. */
export function DialogRestablecerSegundoFactor({
  superadministrador,
  onClose,
  onDone,
}: {
  superadministrador: Superadministrador | null
  onClose: () => void
  onDone: (s: Superadministrador) => void
}) {
  const restablecer = useRestablecerSegundoFactor()
  const [motivo, setMotivo] = useState("")
  const valido = motivo.trim().length >= 10 && motivo.trim().length <= 500
  const s = superadministrador

  return (
    <AlertDialog
      open={s != null}
      onOpenChange={(open) => {
        if (!open && !restablecer.isPending) {
          setMotivo("")
          restablecer.reset()
          onClose()
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Restablecer segundo factor</AlertDialogTitle>
          <AlertDialogDescription>
            {s?.nombre} deberá configurar de nuevo el segundo factor en su siguiente ingreso. Se cerrarán sus
            sesiones abiertas.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {restablecer.isError && (
          <Alert variant="destructive">
            <WarningIcon aria-hidden="true" />
            <AlertDescription>{getErrorMessage(restablecer.error)}</AlertDescription>
          </Alert>
        )}
        {/* Como el Motivo de los demás modales: label flotante con *, recuadro y contador n / 500 (S.6.FAC.1). */}
        <Field variant="outlined">
          <FieldLabel htmlFor="motivo-2fa">
            Motivo<span data-required-mark="">*</span>
          </FieldLabel>
          <Textarea kind="texto-largo"
            id="motivo-2fa"
            rows={3}
            value={motivo}
            maxLength={500}
            className={TEXTAREA_OUTLINED}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <span className="flex justify-between gap-2">
            <FieldDescription>Entre 10 y 500 caracteres.</FieldDescription>
            <CharacterCounter value={motivo} max={500} />
          </span>
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={restablecer.isPending}><XIcon data-icon="inline-start" />Cancelar</AlertDialogCancel>
          <Button
            color="primary"
            disabled={!valido || restablecer.isPending || !s}
            onClick={() =>
              s &&
              restablecer.mutate(
                { correo: s.correo, motivo: motivo.trim() },
                {
                  onSuccess: () => {
                    setMotivo("")
                    onDone(s)
                  },
                },
              )
            }
          >
            {/* El mismo ícono de la acción en la tabla (llave). */}
            {restablecer.isPending ? <Spinner data-icon="inline-start" /> : <KeyIcon data-icon="inline-start" />}
            Confirmar restablecimiento
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
