import type { ReactNode } from "react"

import { WarningCircleIcon } from "@/components/ui/icons"

/** Aviso fijo del cuestionario (valoración alternativa, período No calificable). */
export function AvisoAmbar({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="border-orange-stroke bg-orange-22 text-foreground flex items-start gap-3 rounded-md border px-4 py-3 text-sm">
      <WarningCircleIcon className="text-orange mt-0.5 size-5 shrink-0" />
      <p>{children}</p>
    </div>
  )
}
