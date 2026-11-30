import { useState } from "react"

import { cn } from "@/lib/utils"

import type { CeldaMapa } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"
import { DIAS_MAPA, rotuloFranja } from "@/features/gestion-estudiantil/convivencia/tiempo/utils/formato"

const FRANJAS = Array.from({ length: 12 }, (_, i) => i * 2)

/** Mapa de calor día × franja de dos horas; al tocar una celda se lee la franja y el número. */
export function BloqueMapa({ filas }: { filas: CeldaMapa[] }) {
  const [elegida, setElegida] = useState<{ dia: number; franja: number } | null>(null)
  const sinHora = filas.filter((c) => c.sin_hora).reduce((s, c) => s + c.cantidad, 0)
  const celdas = new Map(
    filas.filter((c) => !c.sin_hora && c.dia != null && c.franja_inicio != null).map((c) => [`${c.dia}-${c.franja_inicio}`, c.cantidad]),
  )
  const maximo = Math.max(1, ...celdas.values())
  const cantidadElegida = elegida ? (celdas.get(`${elegida.dia}-${elegida.franja}`) ?? 0) : 0

  return (
    <div className="flex flex-col gap-3">
      <p className="min-h-5 text-sm" aria-live="polite">
        {elegida ? (
          <>
            <span className="font-medium">
              {DIAS_MAPA.find((d) => d.dia === elegida.dia)?.nombre}, {rotuloFranja(elegida.franja)}
            </span>
            : <span className="tabular-nums">{cantidadElegida}</span> {cantidadElegida === 1 ? "situación" : "situaciones"}
          </>
        ) : (
          <span className="text-muted-foreground">Toque una celda para ver la franja y el número de situaciones.</span>
        )}
      </p>
      <div className="grid grid-cols-[auto_repeat(7,minmax(0,1fr))] gap-1 text-xs">
        <span />
        {DIAS_MAPA.map((d) => (
          <span key={d.dia} className="text-center text-muted-foreground">
            {d.corto}
          </span>
        ))}
        {FRANJAS.map((franja) => (
          <div key={franja} className="contents">
            <span className="pr-2 text-right leading-7 text-muted-foreground tabular-nums">{rotuloFranja(franja)}</span>
            {DIAS_MAPA.map((d) => {
              const cantidad = celdas.get(`${d.dia}-${franja}`) ?? 0
              const activa = elegida?.dia === d.dia && elegida.franja === franja
              return (
                <button
                  key={d.dia}
                  type="button"
                  aria-label={`${d.nombre} ${rotuloFranja(franja)}: ${cantidad}`}
                  onClick={() => setElegida({ dia: d.dia, franja })}
                  className={cn(
                    "h-7 rounded-sm border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    activa && "ring-2 ring-primary",
                  )}
                  style={{
                    backgroundColor: cantidad ? `color-mix(in oklab, var(--blue) ${Math.round(15 + (cantidad / maximo) * 85)}%, transparent)` : undefined,
                  }}
                />
              )
            })}
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {sinHora} {sinHora === 1 ? "situación sin hora registrada" : "situaciones sin hora registrada"}
      </p>
    </div>
  )
}
