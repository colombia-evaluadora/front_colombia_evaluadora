import * as React from "react"

import { diasDeArrastre, rangoDeArrastre } from "@/features/planeador/lib/calendario-arrastre"

interface Params {
  seleccionables: ReadonlySet<string>
  /** Sin esto no se puede crear (sin permiso): el arrastre no arranca. */
  onCrear?: (desde: string, hasta: string) => void
}

export interface CalendarioArrastre {
  /** Días resaltados mientras se arrastra. */
  marcados: ReadonlySet<string>
  iniciar: (fecha: string) => void
  /** `botones` de `PointerEvent.buttons`: 0 = se soltó fuera de las celdas, el arrastre se cancela. */
  pasar: (fecha: string, botones: number) => void
  soltar: (fecha: string) => void
}

const SIN_MARCAS: ReadonlySet<string> = new Set()

/** Arrastre sobre las celdas de día; lo marcado se calcula en render a partir de inicio y día actual. */
export function useCalendarioArrastre({ seleccionables, onCrear }: Params): CalendarioArrastre {
  const [arrastre, setArrastre] = React.useState<{ inicio: string; actual: string } | null>(null)

  return {
    marcados: arrastre ? new Set(diasDeArrastre(arrastre.inicio, arrastre.actual, seleccionables)) : SIN_MARCAS,
    iniciar: (fecha) => {
      if (onCrear && seleccionables.has(fecha)) setArrastre({ inicio: fecha, actual: fecha })
    },
    pasar: (fecha, botones) =>
      setArrastre((previo) => {
        if (!previo || botones === 0) return null
        return previo.actual === fecha ? previo : { ...previo, actual: fecha }
      }),
    soltar: (fecha) => {
      if (!arrastre) return
      const rango = rangoDeArrastre(arrastre.inicio, fecha, seleccionables)
      setArrastre(null)
      if (rango) onCrear?.(rango.desde, rango.hasta)
    },
  }
}
