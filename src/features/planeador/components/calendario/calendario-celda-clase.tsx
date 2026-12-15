import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ClockIcon } from "@/components/ui/icons"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import { estadoDeClase, etiquetaGrupoClase, horaCorta } from "@/features/planeador/lib/calendario-clases"

interface CalendarioCeldaClaseProps {
  clase: SesionCalendario
  hoy: string
  onAbrir?: (clase: SesionCalendario) => void
  horaSinCero?: boolean
}

export function CalendarioCeldaClase({ clase, hoy, onAbrir, horaSinCero }: CalendarioCeldaClaseProps) {
  const estado = estadoDeClase(clase, hoy)
  return (
    <Button
      variant="outline"
      color="neutral"
      size="sm"
      onClick={() => onAbrir?.(clase)}
      className="h-auto w-full min-w-0 flex-col items-stretch gap-0.5 py-1.5 text-left font-normal"
    >
      <span className="flex items-center justify-between gap-1">
        <span className="flex items-center gap-1 font-bold">
          <ClockIcon className="size-3.5" />
          {horaCorta(clase.hora_inicio, horaSinCero)}
        </span>
        {estado && (
          <Badge variant="soft" color={estado === "registrada" ? "success" : "warning"}>
            {estado === "registrada" ? "Registrada" : "Pendiente"}
          </Badge>
        )}
      </span>
      <span className="text-muted-foreground truncate">
        {etiquetaGrupoClase(clase)} · {clase.asignatura}
      </span>
    </Button>
  )
}
