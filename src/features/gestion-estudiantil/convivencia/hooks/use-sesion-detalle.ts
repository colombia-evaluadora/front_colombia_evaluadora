import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import type { SesionDetalle } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { descargarActa } from "@/features/gestion-estudiantil/convivencia/api/descargar-reportes"
import { nombreActa } from "@/features/gestion-estudiantil/convivencia/utils/comite"

/** Acta en PDF del detalle de una sesión (G.2.COM.SES.4). */
export function useSesionDetalle(sesion: SesionDetalle) {
  const { notify } = useNotify()
  const [descargando, setDescargando] = useState(false)

  async function descargar() {
    setDescargando(true)
    try {
      await descargarActa(sesion.id, nombreActa(sesion))
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      setDescargando(false)
    }
  }

  return {
    descargando,
    descargar,
  }
}
