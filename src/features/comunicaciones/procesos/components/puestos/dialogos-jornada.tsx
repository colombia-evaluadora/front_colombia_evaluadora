import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { WarningIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { CharacterCounter } from "@/components/ui/character-counter"
import { useRegistrarIncidencia, useRetirarEquipo } from "@/features/comunicaciones/procesos/api/puesto-jornada"
import type { EquipoPuesto, TipoIncidencia } from "@/features/comunicaciones/procesos/api/puesto-jornada"

/**
 * M.4.PUE.3d «¿Retirar el Equipo N?». Retirar nunca toca un voto ya aceptado: si el equipo tiene un elector
 * habilitado que aún no votó, su habilitación se cancela y puede pasar a otro equipo.
 */
export function DialogoRetirarEquipo({
  puesto,
  equipo,
  onCerrar,
  onHecho,
}: {
  puesto: number
  equipo: EquipoPuesto
  onCerrar: () => void
  onHecho: (mensaje: string) => void
}) {
  const retirar = useRetirarEquipo(puesto)
  return (
    <Dialog open onOpenChange={(o) => !o && !retirar.isPending && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-6 text-red" />
            ¿Retirar el Equipo {equipo.numero}?
          </DialogTitle>
          <DialogDescription>
            {equipo.conElectorSinVotar
              ? "Tiene un elector habilitado que aún no ha votado: su habilitación se cancelará y podrá pasar a otro equipo. El equipo queda fuera de servicio hasta activarlo de nuevo con un código."
              : "El equipo queda fuera de servicio hasta activarlo de nuevo con un código."}
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={retirar.isError ? retirar.error : null} />
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={retirar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />Cancelar
          </Button>
          <Button
            color="destructive"
            disabled={retirar.isPending}
            onClick={() => retirar.mutate(equipo.id, { onSuccess: () => onHecho(`Equipo ${equipo.numero} retirado.`) })}
          >
            Retirar equipo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const TITULO: Record<TipoIncidencia, string> = {
  NO_EN_PADRON: "No está en el padrón",
  SIN_DOCUMENTO: "Sin documento o identidad dudosa",
}

const MAX_TEXTO = 500

/** Incidencia del puesto: la registra el jurado y la tramita el Administrador del proceso. */
export function DialogoIncidencia({
  puesto,
  tipo,
  documento: documentoInicial,
  onCerrar,
  onHecho,
}: {
  puesto: number
  tipo: TipoIncidencia
  documento: string
  onCerrar: () => void
  onHecho: (mensaje: string) => void
}) {
  const registrar = useRegistrarIncidencia(puesto)
  const [documento, setDocumento] = useState(documentoInicial)
  const [texto, setTexto] = useState("")
  const [intentado, setIntentado] = useState(false)
  const falta = !texto.trim()

  const guardar = () => {
    setIntentado(true)
    if (falta) return
    registrar.mutate(
      { tipo, documento: documento.trim(), texto: texto.trim() },
      { onSuccess: () => onHecho("Incidencia registrada. La tramita el Administrador del proceso.") },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !registrar.isPending && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Registrar incidencia</DialogTitle>
          <DialogDescription>{TITULO[tipo]}. La tramita el Administrador del proceso.</DialogDescription>
        </DialogHeader>
        <form
          id="form-incidencia-puesto"
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault()
            guardar()
          }}
        >
          <Field variant="outlined">
            <FieldLabel htmlFor="incidencia-documento">Documento</FieldLabel>
            <Input id="incidencia-documento" maxLength={20} value={documento} placeholder="Agregar" onChange={(ev) => setDocumento(ev.target.value)} />
          </Field>
          <Field variant="outlined" data-invalid={intentado && falta}>
            <FieldLabel htmlFor="incidencia-texto">
              Descripción <span className="text-red">*</span>
            </FieldLabel>
            <Textarea
              className={TEXTAREA_OUTLINED}
              id="incidencia-texto"
              maxLength={MAX_TEXTO}
              aria-invalid={intentado && falta}
              value={texto}
              placeholder="Agregar"
              onChange={(ev) => setTexto(ev.target.value)}
            />
            <CharacterCounter value={texto} max={MAX_TEXTO} />
            {intentado && falta && <p className="text-sm text-red">La descripción es obligatoria.</p>}
          </Field>
        </form>
        <ErrorNoticeBanner error={registrar.isError ? registrar.error : null} />
        <DialogFooter className="items-center">
          <span className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</span>
          <Button variant="outline" color="neutral" disabled={registrar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />Cancelar
          </Button>
          <Button type="submit" form="form-incidencia-puesto" disabled={registrar.isPending}>
            Registrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Confirmación simple de la jornada (cerrar puesto, cancelar habilitación). */
export function DialogoConfirmar({
  titulo,
  texto,
  accion,
  etiquetaCancelar = "Cancelar",
  bloqueo = null,
  pendiente,
  error,
  onCancelar,
  onConfirmar,
}: {
  titulo: string
  texto: string
  accion: string
  etiquetaCancelar?: string
  /** Motivo por el que todavía no se puede confirmar (deshabilita la acción). */
  bloqueo?: string | null
  pendiente: boolean
  error: unknown
  onCancelar: () => void
  onConfirmar: () => void
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && !pendiente && onCancelar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-6 text-red" />
            {titulo}
          </DialogTitle>
          <DialogDescription>{texto}</DialogDescription>
        </DialogHeader>
        {bloqueo && (
          <p role="alert" className="rounded-lg border border-red-stroke bg-red-22 px-3 py-2 text-sm text-red">{bloqueo}</p>
        )}
        <ErrorNoticeBanner error={error} />
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={pendiente} onClick={onCancelar}>
            <XIcon data-icon="inline-start" />{etiquetaCancelar}
          </Button>
          <Button color="destructive" disabled={pendiente || Boolean(bloqueo)} onClick={onConfirmar}>
            {accion}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
