import { useEffect, useState } from "react"

import { PaperclipIcon } from "@/components/ui/icons"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"

/** Abre un archivo guardado (adjunto de una respuesta o evidencia). El token de vista se pide al hacer clic. */
export function EnlaceArchivo({ pk, nombre }: { pk: number; nombre: string }) {
  const [abriendo, setAbriendo] = useState(false)
  const { data: url, isError } = useArchivoViewUrl(abriendo ? pk : null)

  useEffect(() => {
    if (!abriendo || !(url || isError)) return
    if (url) window.open(url, "_blank", "noopener,noreferrer")
    setAbriendo(false)
  }, [abriendo, url, isError])

  return (
    <button
      type="button"
      disabled={abriendo}
      onClick={() => setAbriendo(true)}
      className="flex min-w-0 items-center gap-1.5 text-sm text-primary hover:underline disabled:text-muted-foreground"
    >
      <PaperclipIcon className="size-4 shrink-0" />
      <span className="max-w-56 truncate">{nombre}</span>
    </button>
  )
}
