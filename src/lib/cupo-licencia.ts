import type { AxiosRequestConfig } from "axios"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"

const RUTA = `/sso-admin/licencia/${env.NAME}`

interface ReservaCupo {
  /** false: la plataforma no tiene licencia configurada y no hay cupo que apartar. */
  exigida: boolean
  id: string | null
}

/**
 * Aparta un cupo de la licencia mientras se crea el establecimiento y lo devuelve si no se crea.
 * Va sin la clave de idempotencia de la cola: cada reintento necesita una reserva nueva.
 */
export async function conCupoReservado<T>(crear: () => Promise<T>, req?: AxiosRequestConfig): Promise<T> {
  const reserva = (await api.post(`${RUTA}/reservas`, undefined, {
    background: req?.background,
  })) as unknown as ReservaCupo
  try {
    return await crear()
  } catch (error) {
    if (reserva.exigida) {
      // Si no llega, la reserva vence sola.
      await api.post(`${RUTA}/reservas/${reserva.id}/abandonar`, undefined, { background: true }).catch(() => {})
    }
    throw error
  }
}

export function pedirAmpliacionCupo(cupoAdicional: number, motivo: string) {
  return api.post(`${RUTA}/ampliaciones`, { CUPO_ADICIONAL: cupoAdicional, MOTIVO: motivo })
}
