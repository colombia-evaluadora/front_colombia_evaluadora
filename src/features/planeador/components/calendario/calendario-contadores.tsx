import type * as React from "react"

import { Button } from "@/components/ui/button"
import {
  AlarmIcon,
  CalendarBlankIcon,
  ClipboardTextIcon,
  ClockCountdownIcon,
  PersonCheckIcon,
  PlayArrowIcon,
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
  /** Ícono de las tarjetas informativas de la agenda (A.3.AGE.1). */
  IconInformativo: React.ComponentType<{ className?: string }>
}

const CONTADORES: readonly ContadorDef[] = [
  { clave: "programada", etiqueta: "Programadas", Icon: CalendarBlankIcon, IconInformativo: CalendarBlankIcon },
  { clave: "en-curso", etiqueta: "En curso", Icon: ClockCountdownIcon, IconInformativo: PlayArrowIcon },
  { clave: "por-calificar", etiqueta: "Por calificar", Icon: ClipboardTextIcon, IconInformativo: ClipboardTextIcon },
  { clave: "retrasada", etiqueta: "Retrasadas", Icon: XCircleIcon, IconInformativo: AlarmIcon },
  { clave: "asistencias", etiqueta: "Asistencias pendientes", Icon: PersonCheckIcon, IconInformativo: PersonCheckIcon },
]

interface CalendarioContadoresProps {
  conteos: ActividadesStatsCounts | undefined
  estado: ActividadStatus | undefined
  soloAsistenciasPendientes: boolean
  /** Elegir el estado activo lo quita (`undefined`). */
  onEstado: (estado: ActividadStatus | undefined) => void
  onAsistenciasPendientes: () => void
  /** Tarjetas de solo lectura: ni botones ni filtro, y los íconos de la agenda. */
  informativas?: boolean
}

/** Contadores que son filtro rápido: el elegido queda resaltado y volver a pulsarlo lo quita. Con `informativas` solo informan. */
export function CalendarioContadores({
  conteos,
  estado,
  soloAsistenciasPendientes,
  onEstado,
  onAsistenciasPendientes,
  informativas = false,
}: CalendarioContadoresProps) {
  return (
    <ul aria-label="Resumen por estado" className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
      {CONTADORES.map(({ clave, etiqueta, Icon, IconInformativo }) => {
        const activo = clave === "asistencias" ? soloAsistenciasPendientes : estado === clave
        const valor = clave === "asistencias" ? conteos?.asistenciasPendientes : conteos?.[clave]
        const anillo = clave === "asistencias" ? "bg-orange" : STATUS_RING[clave]
        if (informativas) {
          return (
            <li key={clave} className="bg-card flex items-center gap-3 rounded-md border px-3 py-2">
              <span
                aria-hidden="true"
                className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", anillo)}
              >
                <IconInformativo className="size-5 text-white" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-xl leading-tight font-bold tabular-nums">{valor ?? "-"}</span>
                <span className="text-muted-foreground text-xs leading-tight">{etiqueta}</span>
              </span>
            </li>
          )
        }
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
