import { Button } from "@/components/ui/button"
import { InfoIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { Tarjeta } from "@/features/inicio/api/types/inicio"

/** Ficha del indicador (ⓘ): qué mide, cómo se lee y cómo se calcula. */
export function Ficha({ tarjeta }: { tarjeta: Tarjeta }) {
  const f = tarjeta.ficha
  if (!f) return null
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label={`Ficha de ${tarjeta.titulo}`} />}
      >
        <InfoIcon />
      </TooltipTrigger>
      <TooltipContent className="flex max-w-xs flex-col gap-1 text-left">
        {f.comoSeLee || f.comoSeCalcula ? (
          <>
            <span>
              <b>Qué mide:</b> {f.queMide}
            </span>
            {f.comoSeLee && (
              <span>
                <b>Cómo se lee:</b> {f.comoSeLee}
              </span>
            )}
            {f.comoSeCalcula && (
              <span>
                <b>Cómo se calcula:</b> {f.comoSeCalcula}
              </span>
            )}
          </>
        ) : (
          f.queMide
        )}
      </TooltipContent>
    </Tooltip>
  )
}
