import { useState, type ReactNode } from "react"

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

const MOTIVO_MIN = 10
const MOTIVO_MAX = 500

/**
 * Restablecer el segundo factor de otra persona, con motivo (Administración del Sistema §13.3): de un
 * Superadministrador (S.6.FAC.1) o de un funcionario (E.3.FAC.1). La persona configura de nuevo la verificación en su
 * siguiente ingreso y se le cierran las sesiones; recibe el correo S.8.COR.1e.
 */
export function DialogRestablecerSegundoFactor({
  nombre,
  pending,
  error,
  onConfirmar,
  onClose,
  descripcion,
}: {
  /** `null` = cerrado. */
  nombre: string | null
  /**
   * Qué le pasa a la persona. Por defecto, la del Superadministrador (lo configura de nuevo al entrar, es obligatorio);
   * para un funcionario el segundo factor es opcional y queda inactivo (E.3.FAC.1).
   */
  descripcion?: (nombre: ReactNode) => ReactNode
  pending: boolean
  error: unknown
  onConfirmar: (motivo: string) => void
  onClose: () => void
}) {
  const [motivo, setMotivo] = useState("")
  // Otra persona (o cerrar tras confirmar): el motivo empieza vacío.
  const [para, setPara] = useState(nombre)
  if (nombre !== para) {
    setPara(nombre)
    setMotivo("")
  }
  const largo = motivo.trim().length
  const valido = largo >= MOTIVO_MIN && largo <= MOTIVO_MAX
  const nombreResaltado = <strong className="font-semibold text-foreground">{nombre}</strong>

  return (
    <AlertDialog
      open={nombre != null}
      onOpenChange={(open) => {
        if (!open && !pending) {
          setMotivo("")
          onClose()
        }
      }}
    >
      <AlertDialogContent className="data-[size=default]:sm:max-w-xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Restablecer segundo factor</AlertDialogTitle>
          <AlertDialogDescription>
            {descripcion && nombre != null ? (
              descripcion(nombreResaltado)
            ) : (
              <>
                {nombreResaltado} deberá configurar de nuevo el segundo factor en su siguiente ingreso. Se cerrarán sus
                sesiones abiertas y le avisaremos por correo.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <Alert variant="destructive">
            <WarningIcon aria-hidden="true" />
            <AlertDescription>{getErrorMessage(error)}</AlertDescription>
          </Alert>
        ) : null}
        {/* Como el Motivo de los demás modales: label flotante con *, recuadro y contador n / 500. */}
        <Field variant="outlined">
          <FieldLabel htmlFor="motivo-2fa">
            Motivo<span data-required-mark="">*</span>
          </FieldLabel>
          <Textarea placeholder="Agregar"
            kind="texto-largo"
            id="motivo-2fa"
            rows={3}
            value={motivo}
            maxLength={MOTIVO_MAX}
            className={TEXTAREA_OUTLINED}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <span className="flex justify-between gap-2">
            <FieldDescription>
              Entre {MOTIVO_MIN} y {MOTIVO_MAX} caracteres.
            </FieldDescription>
            <CharacterCounter value={motivo} max={MOTIVO_MAX} />
          </span>
        </Field>
        <AlertDialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          {/* Sin motivo escrito: Cerrar; con algo escrito, Cancelar lo borra sin cerrar. */}
          {motivo ? (
            <Button variant="outline" color="neutral" disabled={pending} onClick={() => setMotivo("")}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
          ) : (
            <AlertDialogCancel variant="outline" color="neutral" disabled={pending}>
              <XIcon data-icon="inline-start" />
              Cerrar
            </AlertDialogCancel>
          )}
          <Button
            color="primary"
            disabled={!valido || pending || nombre == null}
            onClick={() => {
              onConfirmar(motivo.trim())
            }}
          >
            {/* El mismo ícono de la acción en la tabla (llave). */}
            {pending ? <Spinner data-icon="inline-start" /> : <KeyIcon data-icon="inline-start" />}
            Confirmar restablecimiento
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
