import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  TIPO_DIA_INHABIL_LABEL,
  type DiaInhabil,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import type { CalendarioArrastre } from "@/features/planeador/hooks/use-calendario-arrastre"

interface CalendarioFondoDiasProps {
  dias: string[]
  hoy: string
  inhabiles: Map<string, DiaInhabil>
  /** Con `arrastre` y `onDia` el fondo es interactivo, pero solo en los días seleccionables. */
  seleccionables?: ReadonlySet<string>
  arrastre?: CalendarioArrastre
  onDia?: (fecha: string) => void
  /** Mes: los días de otro mes se atenúan. */
  fueraDeMes?: (fecha: string) => boolean
}

function motivoDe(dia: DiaInhabil): string {
  return [TIPO_DIA_INHABIL_LABEL[dia.tipo], dia.motivo].filter(Boolean).join(": ")
}

/** Columnas de día detrás de las barras: resaltan hoy, atenúan lo no elegible y reciben clic y arrastre en vacío. */
export function CalendarioFondoDias({
  dias,
  hoy,
  inhabiles,
  seleccionables,
  arrastre,
  onDia,
  fueraDeMes,
}: CalendarioFondoDiasProps) {
  const interactivo = Boolean(arrastre && onDia && seleccionables)
  return (
    <div
      aria-hidden={interactivo ? undefined : true}
      className="absolute inset-0 grid"
      style={{ gridTemplateColumns: `repeat(${dias.length}, minmax(0, 1fr))` }}
    >
      {dias.map((fecha) => {
        const inhabil = inhabiles.get(fecha)
        const elegible = interactivo && seleccionables?.has(fecha) === true
        // `aria-disabled` y no `disabled`: el botón deshabilitado no recibe el puntero y cortaría el arrastre.
        const celda = (
          <Button
            variant="ghost"
            color="neutral"
            tabIndex={elegible ? 0 : -1}
            aria-disabled={!elegible}
            aria-label={`Crear el ${fecha}`}
            onPointerDown={(e) => e.button === 0 && arrastre?.iniciar(fecha)}
            onPointerEnter={(e) => arrastre?.pasar(fecha, e.buttons)}
            onPointerUp={() => arrastre?.soltar(fecha)}
            onClick={(e) => {
              if (e.detail === 0 && elegible) onDia?.(fecha)
            }}
            className={cn(
              "h-full w-full touch-none rounded-none border-l first:border-l-0",
              !elegible && "cursor-default",
              fecha === hoy && "bg-primary-22",
              arrastre?.marcados.has(fecha) && "bg-primary-22 ring-primary ring-2 ring-inset",
              (inhabil || fueraDeMes?.(fecha) || (interactivo && !elegible)) && "bg-muted-22 opacity-60",
            )}
          />
        )
        if (!inhabil) return <div key={fecha}>{celda}</div>
        return (
          <Tooltip key={fecha}>
            <TooltipTrigger render={<div className="h-full" />}>{celda}</TooltipTrigger>
            <TooltipContent>{motivoDe(inhabil)}</TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}
