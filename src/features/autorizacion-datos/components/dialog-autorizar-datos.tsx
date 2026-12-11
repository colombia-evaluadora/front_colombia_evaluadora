import { useState, type ReactNode } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { InfoIcon, ShieldCheckIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"

import type { AutorizacionEstablecimiento } from "@/features/autorizacion-datos/api/types"
import { pendientesDe } from "@/features/autorizacion-datos/lib/autorizaciones"

interface DialogAutorizarDatosProps {
  /** null = cerrado. Se muestran solo los que todavía no autorizan. */
  establecimientos: AutorizacionEstablecimiento[] | null
  onOpenChange: (open: boolean) => void
  /** Hace la llamada; si tira, el error se muestra en el modal y este sigue abierto. */
  onAutorizar: (establecimientoIds: number[]) => Promise<void>
  /** Texto bajo el título (para quién es la autorización). */
  descripcion?: string
  /** Etiqueta de cada casilla (p. ej. «IE Central · Sede principal · Mañana»); por defecto, el establecimiento. */
  etiquetaDe?: (e: AutorizacionEstablecimiento) => string
  /** Aviso informativo bajo las casillas (U.3.EST.1c: «Es opcional…»). */
  aviso?: ReactNode
}

/**
 * U.3.EST.1c "Autorizar el tratamiento de datos": una casilla por establecimiento
 * pendiente (todas marcadas al abrir), "Ahora no" y "Autorizar". Sin X en la esquina:
 * el pie ya ofrece salir. Lo usan Consultar inscripción (público) y Mi cuenta.
 */
export function DialogAutorizarDatos({ establecimientos, onOpenChange, ...rest }: DialogAutorizarDatosProps) {
  return (
    <Dialog open={establecimientos != null} onOpenChange={onOpenChange}>
      <DialogContent>
        {establecimientos && (
          // Se monta con cada apertura: las casillas arrancan marcadas.
          <Contenido establecimientos={pendientesDe(establecimientos)} onOpenChange={onOpenChange} {...rest} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function Contenido({
  establecimientos,
  onOpenChange,
  onAutorizar,
  descripcion,
  etiquetaDe,
  aviso,
}: Omit<DialogAutorizarDatosProps, "establecimientos"> & { establecimientos: AutorizacionEstablecimiento[] }) {
  const [elegidos, setElegidos] = useState<number[]>(() => establecimientos.map((e) => e.establecimientoId))
  const [intentado, setIntentado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const alternar = (id: number, marcado: boolean) =>
    setElegidos(marcado ? [...elegidos, id] : elegidos.filter((x) => x !== id))

  async function autorizar() {
    setIntentado(true)
    if (elegidos.length === 0) return
    setGuardando(true)
    setError(null)
    try {
      await onAutorizar(elegidos)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ShieldCheckIcon className="text-primary size-5 shrink-0" aria-hidden />
          Autorizar el tratamiento de datos
        </DialogTitle>
        <DialogDescription>
          {descripcion ??
            "Marque los establecimientos que pueden consultar los datos del aspirante y del acudiente (Ley 1581 de 2012)."}
        </DialogDescription>
      </DialogHeader>

      {error && (
        <Alert variant="destructive">
          <WarningIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <MarcoOpciones
        id="autorizar-establecimientos"
        label="Establecimientos"
        required
        contentClassName="flex-col items-start gap-y-3"
        error={intentado && elegidos.length === 0 ? "Marque al menos un establecimiento." : undefined}
      >
        {establecimientos.map((e) => (
          <label key={e.establecimientoId} className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={elegidos.includes(e.establecimientoId)}
              disabled={guardando}
              onCheckedChange={(c) => alternar(e.establecimientoId, Boolean(c))}
              aria-invalid={intentado && elegidos.length === 0}
            />
            {etiquetaDe ? etiquetaDe(e) : e.establecimiento}
          </label>
        ))}
      </MarcoOpciones>

      {aviso && (
        <Alert variant="info">
          <InfoIcon />
          <AlertDescription>{aviso}</AlertDescription>
        </Alert>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" color="neutral" disabled={guardando} onClick={() => onOpenChange(false)}>
          <XIcon data-icon="inline-start" />
          Ahora no
        </Button>
        <Button type="button" disabled={guardando} onClick={() => void autorizar()}>
          {guardando ? <Spinner data-icon="inline-start" /> : <ShieldCheckIcon data-icon="inline-start" />}
          Autorizar
        </Button>
      </DialogFooter>
    </>
  )
}
