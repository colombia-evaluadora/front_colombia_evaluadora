import type { ReactNode } from "react"

import { InboxIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

/** Mensaje de lista o sección sin datos: ícono grande gris arriba y el texto debajo, como `DataTable` vacía. */
export function EstadoVacio({ icono, children, className }: { icono?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 py-8 text-center text-sm text-muted-foreground", className)}>
      <span aria-hidden className="flex text-border [&_svg]:size-14">
        {icono ?? <InboxIcon />}
      </span>
      {children}
    </div>
  )
}
