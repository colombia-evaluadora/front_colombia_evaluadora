import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * Recuadro gris con datos que no se editan en el formulario (sincronizados, calculados, de otra persona): ícono y
 * título en negrita, nota gris opcional al lado, descripción opcional debajo y, adentro, la `FichaDatos`.
 */
export function RecuadroSoloLectura({
  icono,
  titulo,
  nota,
  descripcion,
  className,
  children,
}: {
  icono: ReactNode
  titulo: ReactNode
  /** Texto corto en gris junto al título (p. ej. «Se cambia desde Establecimientos.»). */
  nota?: ReactNode
  /** Párrafo en gris bajo el título. */
  descripcion?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-4", className)}>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 text-sm">
          <span aria-hidden className="flex shrink-0 text-muted-foreground [&_svg]:size-4">
            {icono}
          </span>
          <span className="font-bold">{titulo}</span>
          {nota ? <span className="text-xs text-muted-foreground">· {nota}</span> : null}
        </div>
        {descripcion ? <div className="text-sm text-muted-foreground">{descripcion}</div> : null}
      </div>
      {children}
    </section>
  )
}
