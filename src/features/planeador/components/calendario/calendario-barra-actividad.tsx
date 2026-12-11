import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { STATUS_BADGE, STATUS_BAR } from "@/features/planeador/api/ui-mappings"
import type { BarraCalendario } from "@/features/planeador/lib/calendario-carriles"

interface CalendarioBarraActividadProps {
  barra: BarraCalendario
  /** Mes: solo nombre y estado. */
  compacta?: boolean
  /** «Todos los niveles»: el título se arma «Rótulo · Título · Nivel». */
  mostrarNivel?: boolean
  rotulo?: string
  onAbrir?: (id: number) => void
  onPrefetch?: (id: number) => void
}

function dm(fecha: string): string {
  return `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`
}

export function CalendarioBarraActividad({
  barra,
  compacta = false,
  mostrarNivel = false,
  rotulo,
  onAbrir,
  onPrefetch,
}: CalendarioBarraActividadProps) {
  const { actividad, colInicio, colFin, carril, continuaAntes, continuaDespues } = barra
  const estado = STATUS_BADGE[actividad.status]
  const titulo = mostrarNivel
    ? [rotulo, actividad.titulo, actividad.nivel].filter(Boolean).join(" · ")
    : actividad.titulo
  const contexto = [
    actividad.gradoGrupo,
    actividad.asignatura ?? actividad.area,
    `${dm(actividad.fechaInicio)} – ${dm(actividad.fechaCierre)}`,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            color="neutral"
            size="sm"
            onClick={() => onAbrir?.(actividad.id)}
            onPointerEnter={() => onPrefetch?.(actividad.id)}
            onFocus={() => onPrefetch?.(actividad.id)}
            style={{ gridColumn: `${colInicio + 1} / ${colFin + 2}`, gridRow: carril + 1 }}
            className={cn(
              "pointer-events-auto mx-0.5 my-0.5 h-auto min-w-0 justify-start gap-1.5 border-l-4 px-2 text-left font-normal",
              compacta ? "py-0.5" : "py-1",
              STATUS_BAR[actividad.status],
            )}
          />
        }
      >
        {continuaAntes && <span aria-hidden="true">◂</span>}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{titulo}</span>
          {!compacta && <span className="text-muted-foreground truncate">{contexto}</span>}
        </span>
        <Badge variant="soft" color={estado.color}>
          {estado.label}
        </Badge>
        {continuaDespues && <span aria-hidden="true">▸</span>}
      </TooltipTrigger>
      <TooltipContent>
        {titulo} · {estado.label}
      </TooltipContent>
    </Tooltip>
  )
}
