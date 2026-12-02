import type { ReactNode } from "react"

import { SeccionPlegable } from "@/components/seccion-plegable"

// Sección colapsable de los formularios del período: la variante `tarjeta` de `SeccionPlegable`
// (`keepMounted`, para que los campos sigan registrados y validándose aunque esté cerrada).
// Sin `title` es una tarjeta fija, como el primer bloque del Período Académico en el prototipo.
export function FormSection({
  title,
  defaultOpen = true,
  children,
}: {
  title?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  if (!title) {
    return <div className="rounded-lg border border-border bg-background px-4 pt-5 pb-5">{children}</div>
  }
  return (
    <SeccionPlegable variante="tarjeta" titulo={title} defaultAbierto={defaultOpen}>
      {children}
    </SeccionPlegable>
  )
}
