import type * as React from "react"

import { Button } from "@/components/ui/button"
import {
  CalendarBlankIcon,
  ClipboardTextIcon,
  ClockCountdownIcon,
  PersonCheckIcon,
  XCircleIcon,
} from "@/components/ui/icons"
import type { ActividadStatus } from "@/features/planeador/api/types/actividad"
import type { ActividadesStatsCounts } from "@/features/planeador/api/query/use-actividades-stats-query"
import { STATUS_RING } from "@/features/planeador/api/ui-mappings"
import { cn } from "@/lib/utils"

type FiltroRapido = Exclude<ActividadStatus, "completada"> | "asistencias"

interface ContadorDef {
  clave: FiltroRapido
  etiqueta: string
  Icon: React.ComponentType<{ className?: string }>
}

const CONTADORES: readonly ContadorDef[] = [
  { clave: "programada", etiqueta: "Programadas", Icon: CalendarBlankIcon },
  { clave: "en-curso", etiqueta: "En curso", Icon: ClockCountdownIcon },
  { clave: "por-calificar", etiqueta: "Por calificar", Icon: ClipboardTextIcon },
  { clave: "retrasada", etiqueta: "Retrasadas", Icon: XCircleIcon },
  { clave: "asistencias", etiqueta: "Asistencias pendientes", Icon: PersonCheckIcon },
]

interface CalendarioContadoresProps {
  conteos: ActividadesStatsCounts | undefined
  estado: ActividadStatus | undefined
  soloAsistenciasPendientes: boolean
  /** Elegir el estado activo lo quita (`undefined`). */
  onEstado: (estado: ActividadStatus | undefined) => void
  onAsistenciasPendientes: () => void
}

/** Contadores que son filtro rápido: el elegido queda resaltado y volver a pulsarlo lo quita. */
export function CalendarioContadores({
  conteos,
  estado,
  soloAsistenciasPendientes,
  onEstado,
  onAsistenciasPendientes,
}: CalendarioContadoresProps) {
  return (
    <ul aria-label="Resumen por estado" className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
      {CONTADORES.map(({ clave, etiqueta, Icon }) => {
        const activo = clave === "asistencias" ? soloAsistenciasPendientes : estado === clave
        const valor = clave === "asistencias" ? conteos?.asistenciasPendientes : conteos?.[clave]
        const anillo = clave === "asistencias" ? "bg-orange" : STATUS_RING[clave]
        return (
          <li key={clave}>
            <Button
              variant={activo ? "soft" : "outline"}
              color={activo ? "primary" : "neutral"}
              aria-pressed={activo}
              onClick={() =>
                clave === "asistencias" ? onAsistenciasPendientes() : onEstado(activo ? undefined : clave)
              }
              className="h-auto w-full justify-start gap-3 px-3 py-2 text-left font-normal whitespace-normal"
            >
              <span
                aria-hidden="true"
                className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", anillo)}
              >
                <Icon className="size-5 text-white" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-xl leading-tight font-bold tabular-nums">{valor ?? "-"}</span>
                <span className="text-muted-foreground text-xs leading-tight">{etiqueta}</span>
              </span>
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
