import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { ServicioSocial } from "@/features/portal/seguimiento/actividades/api/types"
import {
  horasQueFaltan,
  porcentajeServicio,
  textoHoras,
} from "@/features/portal/seguimiento/actividades/utils/servicio-social"

/** Barra de dos tonos: las horas cumplidas (oscuro) y las que faltan (claro), explicadas en una ayuda emergente. */
export function BarraServicioSocial({ servicio }: { servicio: ServicioSocial }) {
  const porcentaje = porcentajeServicio(servicio)
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tooltip>
        <TooltipTrigger
          render={
            <div
              tabIndex={0}
              role="progressbar"
              aria-label="Horas de servicio social"
              aria-valuemin={0}
              aria-valuemax={servicio.horasRequeridas}
              aria-valuenow={servicio.horas}
              aria-valuetext={textoHoras(servicio)}
              className="h-3 min-w-48 flex-1 overflow-hidden rounded-full bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          }
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${porcentaje}%` }} />
        </TooltipTrigger>
        <TooltipContent className="max-w-64">
          <ul className="flex flex-col gap-1">
            <li className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-hidden />
              Horas cumplidas: {servicio.horas}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full bg-muted ring-1 ring-border" aria-hidden />
              Horas que faltan: {horasQueFaltan(servicio)}
            </li>
          </ul>
        </TooltipContent>
      </Tooltip>
      <span className="text-sm tabular-nums">{textoHoras(servicio)}</span>
    </div>
  )
}
