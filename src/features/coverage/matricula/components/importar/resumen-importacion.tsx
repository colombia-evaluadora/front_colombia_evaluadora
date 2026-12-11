import type { ReactNode } from "react"

import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { cn } from "@/lib/utils"

export interface TarjetaResumen {
  label: string
  valor: number
  /** Nota en naranja bajo la cifra («9 de ellas con advertencia»). */
  nota?: string
  ayuda?: string
}

// Las tarjetas reparten todo el ancho: con 4 o 5 no queda hueco al final.
const COLUMNAS: Record<number, string> = {
  4: "md:grid-cols-4",
  5: "md:grid-cols-5",
}

export function ResumenImportacion({ items, children }: { items: TarjetaResumen[]; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className={cn("grid grid-cols-2 gap-3", COLUMNAS[items.length] ?? "md:grid-cols-4")}>
        {items.map((i) => (
          <div key={i.label} className="rounded-md border p-3">
            <div className="text-sm text-muted-foreground">
              {i.ayuda ? <TituloConAyuda titulo={i.label} ayuda={i.ayuda} /> : i.label}
            </div>
            <div className="text-2xl font-semibold tabular-nums">{i.valor.toLocaleString("es-CO")}</div>
            {i.nota && <div className="text-xs text-orange">{i.nota}</div>}
          </div>
        ))}
      </div>
      {children && <p className="text-sm text-muted-foreground">{children}</p>}
    </div>
  )
}
