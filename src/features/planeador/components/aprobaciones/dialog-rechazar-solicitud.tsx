import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Textarea } from "@/components/ui/textarea"

const MOTIVO_MIN = 10
const MOTIVO_MAX = 500

interface DialogRechazarSolicitudProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  titulo: string
  descripcion: React.ReactNode
  placeholder: string
  textoBoton: string
  pendiente: boolean
  onRechazar: (motivo: string) => void
  /** Icono de alerta junto al título (rechazo de varias notas). */
  conAlerta?: boolean
  /** El «*» de obligatorio delante de la etiqueta (A.2.APR.5b). */
  marcaAlInicio?: boolean
  /** Resumen de lo que se rechaza (tabla de notas). */
  children?: React.ReactNode
}

/** A.2.APR.2: el motivo del rechazo lo ve el Responsable de enseñanza; sirve a corrección, observación y recuperación. */
export function DialogRechazarSolicitud({
  open,
  onOpenChange,
  titulo,
  descripcion,
  placeholder,
  textoBoton,
  pendiente,
  onRechazar,
  conAlerta = false,
  marcaAlInicio = false,
  children,
}: DialogRechazarSolicitudProps) {
  const [motivo, setMotivo] = React.useState("")
  const largo = motivo.trim().length
  const valido = largo >= MOTIVO_MIN && largo <= MOTIVO_MAX

  function cambiarAbierto(next: boolean) {
    if (pendiente) return
    if (!next) setMotivo("")
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={cambiarAbierto}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {conAlerta && <WarningIcon className="size-5 shrink-0 text-yellow" />}
            {titulo}
          </DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        {children}
        <Field variant="outlined">
          <FieldLabel htmlFor="motivo-rechazo">
            {marcaAlInicio && <span className="text-red">* </span>}
            Motivo del rechazo
            {!marcaAlInicio && <span className="text-red"> *</span>}
          </FieldLabel>
          <Textarea
            kind="texto-largo"
            id="motivo-rechazo"
            value={motivo}
            placeholder={placeholder}
            maxLength={MOTIVO_MAX}
            onChange={(e) => setMotivo(e.target.value)}
            className="rounded-sm border border-input px-3 py-2 hover:border-ring focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
          />
          <FieldDescription>
            De {MOTIVO_MIN} a {MOTIVO_MAX} caracteres · {motivo.length} / {MOTIVO_MAX}
          </FieldDescription>
        </Field>
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" size="sm" disabled={pendiente} onClick={() => cambiarAbierto(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button size="sm" color="destructive" disabled={!valido || pendiente} onClick={() => onRechazar(motivo.trim())}>
            {pendiente ? <SpinnerIcon className="animate-spin" data-icon="inline-start" /> : <XIcon data-icon="inline-start" />}
            {textoBoton}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
