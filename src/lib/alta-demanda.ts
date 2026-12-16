import { isAxiosError } from "axios"

/** Texto exacto de la Guía (U.7.ALT.1; Regla 31, punto 8). */
export const MENSAJE_ALTA_DEMANDA = "Hay mucha demanda. Intente de nuevo en unos minutos."

export class AltaDemandaError extends Error {
  constructor() {
    super(MENSAJE_ALTA_DEMANDA)
  }
}

/** El servidor limita el ritmo (429) o no da abasto (503). */
export const esEstadoAltaDemanda = (status?: number) => status === 429 || status === 503

/** `too_many_attempts` también es 429, pero es la cuenta bloqueada: no es alta demanda. */
export function esAltaDemanda(error: unknown): boolean {
  if (error instanceof AltaDemandaError) return true
  if (!isAxiosError(error) || !esEstadoAltaDemanda(error.response?.status)) return false
  return (error.response?.data as { error?: string } | undefined)?.error !== "too_many_attempts"
}
