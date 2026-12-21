import type { ReactNode } from "react"

import { InfoIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * Título (de columna o de campo) con ⓘ y tooltip que lo explica. `pointer-events-auto`: dentro de un label
 * flotante (que es `pointer-events-none`) el ⓘ igual recibe el mouse.
 */
export function TituloConAyuda({ titulo, ayuda, children }: { titulo: string; ayuda: string; children?: ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      {children ?? titulo}
      <IconoAyuda titulo={titulo} ayuda={ayuda} />
    </span>
  )
}

/** Solo el ⓘ con su tooltip, para ponerlo después del `*` de un label que ya pinta el texto. */
export function IconoAyuda({ titulo, ayuda }: { titulo: string; ayuda: string }) {
  return (
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              aria-label={`Qué es ${titulo}`}
              className="pointer-events-auto inline-flex rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          }
        >
          <InfoIcon className="size-4" />
        </TooltipTrigger>
        <TooltipContent className="max-w-64">{ayuda}</TooltipContent>
      </Tooltip>
  )
}
