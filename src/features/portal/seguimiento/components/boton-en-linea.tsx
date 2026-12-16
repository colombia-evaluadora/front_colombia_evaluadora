import type { ComponentProps } from "react"

import { OnlineOnlyTooltip } from "@/components/offline/online-only-tooltip"
import { Button } from "@/components/ui/button"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

/** Botón de una escritura: sin conexión queda deshabilitado, con el motivo en un tooltip. */
export function BotonEnLinea({ disabled, ...props }: ComponentProps<typeof Button>) {
  const enLinea = useOnlineOnly()
  return (
    <OnlineOnlyTooltip tooltip={enLinea.tooltip}>
      <Button {...props} disabled={disabled || enLinea.disabled} />
    </OnlineOnlyTooltip>
  )
}
