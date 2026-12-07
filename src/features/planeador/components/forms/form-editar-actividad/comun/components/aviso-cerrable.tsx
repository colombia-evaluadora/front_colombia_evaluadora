import { useState, type ReactNode } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon, XIcon } from "@/components/ui/icons"

/**
 * Aviso del formulario (ámbar o azul) con texto literal del prototipo. `cerrable` agrega la «×»
 * (FRM.5); el cierre es local: el aviso vuelve a aparecer si el padre lo vuelve a montar.
 */
export function AvisoCerrable({
  variante = "warning",
  cerrable = false,
  children,
}: {
  variante?: "warning" | "info"
  cerrable?: boolean
  children: ReactNode
}) {
  const [cerrado, setCerrado] = useState(false)
  if (cerrado) return null
  return (
    <Alert variant={variante} className="col-span-full">
      <InfoIcon />
      <AlertDescription className="pr-6">{children}</AlertDescription>
      {cerrable && (
        <button
          type="button"
          aria-label="Cerrar aviso"
          onClick={() => setCerrado(true)}
          className="text-muted-foreground hover:text-foreground absolute top-2.5 right-3 inline-flex cursor-pointer"
        >
          <XIcon className="size-4" />
        </button>
      )}
    </Alert>
  )
}
