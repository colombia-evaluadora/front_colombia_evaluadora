// oxlint-disable-next-line no-restricted-imports -- último recurso de `avisarSinBanner`
import { toast } from "sonner"

import type { NotifyOptions } from "@/components/notice/pending-notice"

type Avisador = (mensaje: string, opciones?: NotifyOptions) => void

let avisador: Avisador | null = null

/** Lo registra el `NoticeProvider` raíz de `provider.tsx`. */
export function registrarAvisador(nuevo: Avisador): () => void {
  avisador = nuevo
  return () => {
    if (avisador === nuevo) avisador = null
  }
}

/** Último recurso: no hay banner montado donde mostrar el aviso. */
export function avisarSinBanner(mensaje: string, { variant = "success", action }: NotifyOptions = {}) {
  toast[variant](mensaje, { action })
}

/**
 * Aviso en el banner de la app, con el texto tal cual. Sirve fuera de React y sobrevive a la navegación
 * y al cierre del modal que lo pide. En una pantalla con `NoticeProvider` propio, use `useNotify`.
 */
export const avisar: Avisador = (mensaje, opciones) => (avisador ?? avisarSinBanner)(mensaje, opciones)

/** Espera a que la pantalla pinte su propio error: si el texto ya está a la vista, no se repite. */
export function avisarErrorGeneral(mensaje: string) {
  setTimeout(() => {
    const yaALaVista = typeof document !== "undefined" && document.body.textContent?.includes(mensaje)
    if (!yaALaVista) avisar(mensaje, { variant: "error" })
  }, 150)
}
