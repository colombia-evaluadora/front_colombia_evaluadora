import type * as React from "react"

interface CalendarioBandaProps {
  etiqueta: string
  children: React.ReactNode
}

/** Banda de la vista Semana: rótulo a la izquierda y, a la derecha, las columnas de día. */
export function CalendarioBanda({ etiqueta, children }: CalendarioBandaProps) {
  return (
    <div className="flex border-t first:border-t-0">
      <div className="text-muted-foreground w-24 shrink-0 px-2 py-2 text-xs">{etiqueta}</div>
      <div className="relative min-w-0 flex-1">{children}</div>
    </div>
  )
}
