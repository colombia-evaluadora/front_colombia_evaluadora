import * as React from "react"

import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { PaperclipIcon, SpinnerIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"

interface AdjuntoEnlaceProps {
  archivoId: number
  numero: number
}

/** El adjunto se abre en otra pestaña con un token de vista acuñado al hacer clic: la URL no se puede guardar. */
export function AdjuntoEnlace({ archivoId, numero }: AdjuntoEnlaceProps) {
  const { notify } = useNotify()
  const [abriendo, setAbriendo] = React.useState(false)

  async function abrir() {
    setAbriendo(true)
    try {
      const { url } = await fetchArchivoViewUrl(archivoId)
      window.open(url, "_blank", "noopener")
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      setAbriendo(false)
    }
  }

  return (
    <Button type="button" variant="link" size="sm" disabled={abriendo} onClick={() => void abrir()}>
      {abriendo ? <SpinnerIcon className="animate-spin" data-icon="inline-start" /> : <PaperclipIcon data-icon="inline-start" />}
      Adjunto {numero}
    </Button>
  )
}
