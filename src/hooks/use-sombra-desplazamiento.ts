import { useState, type UIEvent } from "react"

/** Para la barra fija sobre una zona con scroll: lleva `data-desplazado` y esta clase. Misma sombra que `TableScreenHeader`. */
export const SOMBRA_DESPLAZADO_CLASS = "relative z-10 transition-shadow data-desplazado:shadow-[0_8px_12px_-8px_rgb(0_0_0/0.25)]"

/** Sombra bajo una barra fija mientras la zona de abajo no está arriba del todo: `onScroll` va en la zona con scroll. */
export function useSombraDesplazamiento() {
  const [desplazado, setDesplazado] = useState(false)
  return {
    desplazado: desplazado || undefined,
    onScroll: (e: UIEvent<HTMLElement>) => setDesplazado(e.currentTarget.scrollTop > 0),
  }
}
