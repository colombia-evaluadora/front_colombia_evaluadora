import { useLayoutEffect, useRef, useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Alto de la fila base de la rejilla (px) y separación entre tarjetas (`gap-4`). */
export const FILA_BASE = 4
const SEPARACION = 16

/**
 * Celda de la rejilla en mampostería (Guía, Sección 23: «las tarjetas no se igualan en altura; las siguientes suben
 * a llenar el espacio libre»). La rejilla tiene filas de 4 px y cada celda ocupa las que pide el alto de su
 * contenido, medido con `ResizeObserver`; así se conserva el orden de lectura y las tarjetas de 2 o 3 columnas.
 */
export function CeldaMamposteria({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [filas, setFilas] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => setFilas(Math.ceil((el.getBoundingClientRect().height + SEPARACION) / FILA_BASE))
    medir()
    const observer = new ResizeObserver(medir)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={cn("min-w-0", className)} style={filas ? { gridRowEnd: `span ${filas}` } : undefined}>
      <div ref={ref}>{children}</div>
    </div>
  )
}
