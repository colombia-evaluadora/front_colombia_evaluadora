import type { ReactNode } from "react"

import { WarningIcon } from "@/components/ui/icons"

interface Props {
  titulo: string
  descripcion: string
  children: ReactNode
}

/** Bloque ámbar con título, texto y una tabla debajo; el mismo de «Solicitudes de aprobación» (LIS.1). */
export function AvisoSeccion({ titulo, descripcion, children }: Props) {
  return (
    <section
      role="alert"
      aria-label={titulo}
      className="mb-4 rounded-md border border-orange-stroke bg-orange-22 px-4 py-3"
    >
      <h2 className="flex items-center gap-2.5 text-base font-semibold text-foreground">
        <WarningIcon className="size-4.5 shrink-0 text-orange" />
        {titulo}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{descripcion}</p>
      <div className="mt-3 overflow-x-auto rounded-md border border-border bg-background">{children}</div>
    </section>
  )
}
