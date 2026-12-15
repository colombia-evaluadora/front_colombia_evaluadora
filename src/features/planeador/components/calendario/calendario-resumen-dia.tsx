import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ClockIcon } from "@/components/ui/icons"
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import { estadoDeClase, etiquetaGrupoClase, horaCorta, resumenDeDia } from "@/features/planeador/lib/calendario-clases"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"

interface CalendarioResumenDiaProps {
  fecha: string
  clases: SesionCalendario[]
  hoy: string
  onAbrirClase?: (clase: SesionCalendario) => void
  horaSinCero?: boolean
}

/** Resumen del día en la vista Mes («N clases» y «Registradas» o «N pendiente(s)»); al pulsarlo abre las clases del día. */
export function CalendarioResumenDia({ fecha, clases, hoy, onAbrirClase, horaSinCero }: CalendarioResumenDiaProps) {
  if (clases.length === 0) return null
  const resumen = resumenDeDia(clases, hoy)
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            color="neutral"
            size="xs"
            className="pointer-events-auto h-auto w-full flex-wrap justify-start gap-1 px-1 py-0.5 text-xs font-normal whitespace-normal"
          />
        }
      >
        <span className="flex items-center gap-1">
          <ClockIcon className="size-3.5" />
          {resumen.total} {resumen.total === 1 ? "clase" : "clases"}
        </span>
        {resumen.pendientes > 0 && (
          <Badge variant="soft" color="warning">
            {resumen.pendientes} {resumen.pendientes === 1 ? "pendiente" : "pendientes"}
          </Badge>
        )}
        {resumen.pendientes === 0 && resumen.registradas === resumen.total && (
          <Badge variant="soft" color="success">
            Registradas
          </Badge>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="flex flex-col gap-2">
        <PopoverHeader>
          <PopoverTitle>Clases del {formatDate(fecha)}</PopoverTitle>
        </PopoverHeader>
        <ul className="flex flex-col gap-1">
          {clases.map((clase) => {
            const estado = estadoDeClase(clase, hoy)
            return (
              <li key={`${clase.fk_grupo}-${clase.fk_asignatura}-${clase.hora_inicio}-${clase.bloque}`}>
                <Button
                  variant="outline"
                  color="neutral"
                  size="sm"
                  onClick={() => onAbrirClase?.(clase)}
                  className="h-auto w-full justify-between gap-2 py-1.5 text-left font-normal whitespace-normal"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold">
                      {horaCorta(clase.hora_inicio, horaSinCero)} · {etiquetaGrupoClase(clase)}
                    </span>
                    <span className="text-muted-foreground">{clase.asignatura}</span>
                  </span>
                  {estado && (
                    <Badge variant="soft" color={estado === "registrada" ? "success" : "warning"}>
                      {estado === "registrada" ? "Registrada" : "Pendiente"}
                    </Badge>
                  )}
                </Button>
              </li>
            )
          })}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
