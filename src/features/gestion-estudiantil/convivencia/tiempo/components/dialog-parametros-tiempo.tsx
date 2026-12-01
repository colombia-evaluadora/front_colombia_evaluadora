import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, LockIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { toDigitsOnly } from "@/lib/text-input"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { useGuardarParametrosTiempo, useParametrosTiempoQuery } from "@/features/gestion-estudiantil/convivencia/tiempo/api/use-tiempo"
import { LLAMADOS_MAX, LLAMADOS_MIN } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  establecimiento: number | null
  /** El permiso del menú Parámetros para editar; el servidor decide con `puede_editar`. */
  puedeEditar: boolean
}

function Formulario({ establecimiento, puedeEditar, onClose }: { establecimiento: number; puedeEditar: boolean; onClose: () => void }) {
  const { notify } = useNotify()
  const parametros = useParametrosTiempoQuery(establecimiento, true)
  const guardar = useGuardarParametrosTiempo()
  const [texto, setTexto] = useState<string | null>(null)

  const actual = parametros.data?.llamados_repetidos
  const valor = texto ?? (actual != null ? String(actual) : "")
  const numero = Number(valor)
  const valido = valor !== "" && Number.isInteger(numero) && numero >= LLAMADOS_MIN && numero <= LLAMADOS_MAX
  const editable = puedeEditar && parametros.data?.puede_editar === true
  const cambio = actual != null && valido && numero !== actual
  const error = valor !== "" && !valido ? `Debe ser un entero entre ${LLAMADOS_MIN} y ${LLAMADOS_MAX}.` : undefined

  const onGuardar = () =>
    guardar.mutate(
      { est: establecimiento, llamados: numero },
      {
        onSuccess: () => {
          notify("Parámetros guardados. Rigen para los cálculos posteriores.")
          onClose()
        },
      },
    )

  return (
    <>
      <ErrorNoticeBanner error={parametros.error ?? guardar.error} />
      <Field orientation="vertical" variant="outlined" data-invalid={Boolean(error) || undefined} className="gap-2">
        <FieldLabel htmlFor="tiempo-llamados">Situaciones para llamado repetido*</FieldLabel>
        <Input
          id="tiempo-llamados"
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={valor}
          disabled={!editable || parametros.isPending}
          aria-invalid={Boolean(error) || undefined}
          onChange={(e) => setTexto(toDigitsOnly(e.target.value))}
        />
        {error ? (
          <FieldError>{error}</FieldError>
        ) : (
          <FieldDescription>
            Un estudiante tiene llamados repetidos cuando supera este número de situaciones en el período elegido.
            {parametros.data && ` Predeterminado: ${parametros.data.predeterminado}.`}
          </FieldDescription>
        )}
      </Field>
      {!editable && !parametros.isPending && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <LockIcon className="size-3.5" />
          Solo consulta: lo modifica el administrador del establecimiento.
        </p>
      )}
      <DialogFooter className="sm:items-center">
        {editable && <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>}
        <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}>
          <XIcon data-icon="inline-start" />
          {cambio ? "Cancelar" : "Cerrar"}
        </DialogClose>
        {editable && (
          <Button size="sm" type="button" disabled={!cambio || guardar.isPending} onClick={onGuardar}>
            <IconoCarga cargando={guardar.isPending}>
              <FloppyDiskIcon data-icon="inline-start" />
            </IconoCarga>
            Guardar
          </Button>
        )}
      </DialogFooter>
    </>
  )
}

/** G.2.TIE.2: «Parámetros de convivencia en el tiempo» (un solo campo; solo consulta si no puede editar). */
export function DialogParametrosTiempo({ open, onOpenChange, establecimiento, puedeEditar }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Parámetros de convivencia en el tiempo</DialogTitle>
          <DialogDescription>Rigen para los cálculos posteriores y los cambios quedan en la Bitácora.</DialogDescription>
        </DialogHeader>
        {open && establecimiento != null && (
          <Formulario establecimiento={establecimiento} puedeEditar={puedeEditar} onClose={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
}
