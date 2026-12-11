import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ChecksIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"

import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { TablaNotasDecision } from "@/features/planeador/components/aprobaciones/tabla-notas-decision"
import { textoAprobarNotas, tituloDecisionNotas } from "@/features/planeador/lib/aprobacion-recuperacion"

interface DialogAprobarNotasProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  solicitudes: SolicitudEstudiante[]
  aprobadas: number
  esRefuerzo: boolean
  pendiente: boolean
  onAprobar: () => void
  /** Textos y tabla propios (resultados de cuestionario); sin ellos, los de notas de recuperación. */
  titulo?: string
  descripcion?: string
  tabla?: ReactNode
}

/** A.2.APR.4a: Aprobar todo, con las notas que siguen por decidir. */
export function DialogAprobarNotas({
  open,
  onOpenChange,
  solicitudes,
  aprobadas,
  esRefuerzo,
  pendiente,
  onAprobar,
  titulo: tituloPropio,
  descripcion,
  tabla,
}: DialogAprobarNotasProps) {
  const titulo = tituloPropio ?? tituloDecisionNotas("aprobar", solicitudes.length)
  return (
    <Dialog open={open} onOpenChange={(next) => !pendiente && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <InfoIcon className="size-5 shrink-0 text-blue" />
            {titulo}
          </DialogTitle>
          <DialogDescription>{descripcion ?? textoAprobarNotas(solicitudes.length, aprobadas, esRefuerzo)}</DialogDescription>
        </DialogHeader>
        {tabla ?? <TablaNotasDecision solicitudes={solicitudes} esRefuerzo={esRefuerzo} />}
        <DialogFooter>
          <Button variant="outline" color="neutral" size="sm" disabled={pendiente} onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button size="sm" color="primary" disabled={pendiente} onClick={onAprobar}>
            {pendiente ? <SpinnerIcon className="animate-spin" data-icon="inline-start" /> : <ChecksIcon data-icon="inline-start" />}
            {titulo}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
