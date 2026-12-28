import { Fragment, type ComponentProps, type ReactNode } from "react"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { cn } from "@/lib/utils"

export interface ParTarjeta {
  id: string
  etiqueta: ReactNode
  valor: ReactNode
  /** Clases extra del valor (p. ej. `tabular-nums`). */
  className?: string
}

interface TarjetaFilaProps extends Omit<ComponentProps<"article">, "title"> {
  /** Dato principal, arriba en negrita. */
  titulo?: ReactNode
  /** Lo que va antes del título en su misma línea (p. ej. la casilla de selección). */
  inicio?: ReactNode
  pares?: ParTarjeta[]
  /** Clases comunes a todos los valores. */
  valorClassName?: string
  /** Contenido bajo los pares (p. ej. la sub-fila de `DataTable`). */
  extra?: ReactNode
  /** Acciones de la fila al pie, siempre visibles. */
  acciones?: ReactNode
  /** Fila inactiva: todo el texto en gris, sin opacidad (contraste). */
  inactiva?: boolean
}

/** Tarjeta por fila de las tablas en celular (< 768 px): título, pares etiqueta → valor y acciones al pie. */
export function TarjetaFila({
  titulo,
  inicio,
  pares = [],
  valorClassName,
  extra,
  acciones,
  inactiva = false,
  className,
  ...props
}: TarjetaFilaProps) {
  return (
    <article
      {...props}
      className={cn(
        "rounded-lg border border-border bg-card p-3 text-sm",
        inactiva && "text-muted-foreground [&_*]:text-muted-foreground!",
        className,
      )}
    >
      {inicio != null || titulo != null ? (
        <div className="flex items-center gap-2">
          {inicio != null ? <div className="shrink-0">{inicio}</div> : null}
          {titulo != null ? <div className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{titulo}</div> : null}
        </div>
      ) : null}
      {pares.length > 0 ? (
        <dl className="mt-2 grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-3 gap-y-1.5">
          {pares.map((par) => (
            <Fragment key={par.id}>
              <dt className="text-muted-foreground">{par.etiqueta}</dt>
              <dd className={cn("min-w-0 [overflow-wrap:anywhere]", valorClassName, par.className)}>{par.valor}</dd>
            </Fragment>
          ))}
        </dl>
      ) : null}
      {extra != null ? <div className="mt-2 min-w-0 overflow-x-auto">{extra}</div> : null}
      {acciones != null ? (
        <div className={cn("mt-3 flex flex-wrap justify-center gap-1 border-t border-border pt-2", ACTIONS_BUTTON_HOVER_CLASS)}>
          {acciones}
        </div>
      ) : null}
    </article>
  )
}
