import type { ReactNode } from "react"

import { getErrorMessage } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, WarningIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { useTarjetasInicioQueries } from "@/features/inicio/api/query/use-inicio-query"
import type { FiltrosInicio, Tarjeta, TarjetaPendiente } from "@/features/inicio/api/types/inicio"
import { CeldaMamposteria } from "@/features/inicio/components/celda-mamposteria"
import { TarjetaInicio } from "@/features/inicio/components/tarjeta/tarjeta-inicio"
import { columnasDe } from "@/features/inicio/lib/rejilla"

/** Clases literales del ancho de cada tarjeta en la rejilla (1, 2 o 3 columnas). */
const SPAN = {
  1: "",
  2: "@min-[520px]/zona:col-span-2",
  3: "@min-[520px]/zona:col-span-2 @min-[700px]/zona:col-span-3",
} as const

// Como el prototipo: las tarjetas de una columna se reparten por turnos (1, 2, 3, 1…), así el espacio libre queda al
// final de las últimas columnas y no entre tarjetas. Clases literales por cada número de columnas.
const COLUMNA_EN_2 = ["@min-[520px]/zona:col-start-1", "@min-[520px]/zona:col-start-2"]
const COLUMNA_EN_3 = ["@min-[700px]/zona:col-start-1", "@min-[700px]/zona:col-start-2", "@min-[700px]/zona:col-start-3"]
const COLUMNA_EN_4 = [
  "@min-[700px]/zona:col-start-1",
  "@min-[700px]/zona:col-start-2",
  "@min-[700px]/zona:col-start-3",
  "@min-[700px]/zona:col-start-4",
]

function columnaPorTurno(turno: number, compacta: boolean) {
  return cn(COLUMNA_EN_2[turno % 2], compacta ? COLUMNA_EN_4[turno % 4] : COLUMNA_EN_3[turno % 3])
}

function clasesPorTurno(anchos: (keyof typeof SPAN)[], compacta: boolean) {
  let turno = 0
  return anchos.map((ancho) => (ancho === 1 ? columnaPorTurno(turno++, compacta) : SPAN[ancho]))
}

function TarjetaCargando({ titulo }: { titulo: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4" aria-busy="true">
      <p className="text-sm font-semibold">{titulo}</p>
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-16 w-full" />
    </div>
  )
}

function TarjetaConError({ titulo, error, onReintentar }: { titulo: string; error: unknown; onReintentar: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4" role="alert">
      <p className="text-sm font-semibold">{titulo}</p>
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <WarningIcon className="size-4 shrink-0 text-red" aria-hidden="true" />
        {getErrorMessage(error)}
      </p>
      <Button type="button" variant="outline" color="neutral" size="sm" className="self-start" onClick={onReintentar}>
        <ArrowCounterClockwiseIcon data-icon="inline-start" />
        Reintentar
      </Button>
    </div>
  )
}

/**
 * Rejilla de una zona: tres tarjetas por fila; dos con el área principal por debajo de 700 px y una por debajo de
 * 520 px, en mampostería (cada tarjeta toma el alto de su contenido). Cada tarjeta se calcula aparte y aparece en
 * cuanto llega; mientras tanto se ve su título. En Requiere su atención las que llegan sin casos no se muestran y,
 * si no queda ninguna, va `vacio`. Una tarjeta con `matricula` (portal del acudiente) se calcula con la de su
 * estudiante; `compacta` dibuja hasta cuatro por fila (las tarjetas de resumen de cada estudiante).
 */
export function RejillaTarjetas({
  pendientes,
  filtros,
  ocultarSinCasos = false,
  vacio = null,
  compacta = false,
  onAmpliar,
  onEngranaje,
  onVer,
}: {
  pendientes: TarjetaPendiente[]
  filtros: FiltrosInicio
  ocultarSinCasos?: boolean
  vacio?: ReactNode
  compacta?: boolean
  onAmpliar: (t: Tarjeta, filtros: FiltrosInicio) => void
  onEngranaje: (t: Tarjeta) => void
  /** Antes de seguir el Ver ↗ de una tarjeta (el portal elige ahí el estudiante de la tarjeta). */
  onVer?: (p: TarjetaPendiente) => void
}) {
  const filtrosDe = (p: TarjetaPendiente) => (p.matricula != null ? { ...filtros, matricula: p.matricula } : filtros)
  const consultas = useTarjetasInicioQueries(pendientes.map((p) => ({ codigo: p.codigo, filtros: filtrosDe(p) })))
  const celdas = pendientes
    .map((pendiente, i) => ({ pendiente, consulta: consultas[i] }))
    .filter(({ consulta }) => !(ocultarSinCasos && consulta.data?.estado === "SIN_CASOS"))

  if (celdas.length === 0) return vacio

  const clases = clasesPorTurno(
    celdas.map(({ consulta }) => (consulta.data && !compacta ? columnasDe(consulta.data) : 1)),
    compacta,
  )

  return (
    <div className="@container/zona">
      <div
        className={cn(
          "grid auto-rows-[4px] grid-flow-row-dense gap-x-4 @min-[520px]/zona:grid-cols-2",
          compacta ? "@min-[700px]/zona:grid-cols-4" : "@min-[700px]/zona:grid-cols-3",
        )}
      >
        {celdas.map(({ pendiente, consulta }, i) => (
          <CeldaMamposteria
            key={`${pendiente.codigo}:${pendiente.matricula ?? ""}`}
            className={clases[i]}
          >
            {consulta.data ? (
              <TarjetaInicio
                tarjeta={consulta.data}
                filtros={filtrosDe(pendiente)}
                onAmpliar={(t) => onAmpliar(t, filtrosDe(pendiente))}
                onEngranaje={onEngranaje}
                onVer={onVer && (() => onVer(pendiente))}
              />
            ) : consulta.isError ? (
              <TarjetaConError titulo={pendiente.titulo} error={consulta.error} onReintentar={() => void consulta.refetch()} />
            ) : (
              <TarjetaCargando titulo={pendiente.titulo} />
            )}
          </CeldaMamposteria>
        ))}
      </div>
    </div>
  )
}
