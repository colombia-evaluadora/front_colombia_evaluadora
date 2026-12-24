import type { ReactNode } from "react"

import { Separator } from "@/components/ui/separator"

export function SeccionLicencia({
  titulo,
  accion,
  children,
}: {
  titulo: string
  accion?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <h2 className="shrink-0 text-base font-medium">{titulo}</h2>
        <Separator className="flex-1" />
        {accion}
      </div>
      {children}
    </section>
  )
}
