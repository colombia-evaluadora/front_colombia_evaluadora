import type { KeyboardEvent } from "react"

/**
 * Sube o baja en `delta` un número escrito como texto («70» o «70,5»), sin bajar de `min` ni pasar de `max`. Conserva
 * el decimal si lo tenía; vacío cuenta como 0.
 */
export function pasoNumero(valor: string, delta: number, { min = 0, max }: { min?: number; max?: number } = {}): string {
  const conDecimal = valor.includes(",")
  const actual = Number(valor.replace(",", ".")) || 0
  const siguiente = Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min, Math.round((actual + delta) * 10) / 10))
  return conDecimal ? siguiente.toFixed(1).replace(".", ",") : String(siguiente)
}

/** ↑ y ↓ dentro del input suben y bajan el número, como las flechas. */
export const teclaPaso = (onPaso: (delta: number) => void) => (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
  e.preventDefault()
  onPaso(e.key === "ArrowUp" ? 1 : -1)
}
