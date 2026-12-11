import { Badge } from "@/components/ui/badge"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { APROBACION } from "@/features/planeador/components/planilla/resultado-estudiante"

/** Estado de la nota de recuperación; — mientras no haya nota que enviar. */
export function CeldaAprobacion({ estudiante }: { estudiante: CalificacionEstudiante }) {
  const estado = estudiante.estadoAprobacion
  const conNota = estudiante.estadoResultado === "CALIFICADO" && estudiante.registrado === true
  if (!estado || !conNota) return <span className="text-muted-foreground">—</span>
  const aprobacion = APROBACION[estado]
  return (
    <div className="flex flex-col items-start gap-1 whitespace-normal">
      <Badge variant="soft" color={aprobacion.color}>
        {aprobacion.etiqueta}
      </Badge>
      {estado === "RECHAZADO" && estudiante.motivoRechazo && (
        <span className="text-muted-foreground text-xs [overflow-wrap:anywhere]">Motivo: {estudiante.motivoRechazo}</span>
      )}
    </div>
  )
}
