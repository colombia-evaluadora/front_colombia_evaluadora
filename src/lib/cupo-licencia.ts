import { isAxiosError, type AxiosRequestConfig } from "axios"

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

export type MotivoBloqueoCreacion =
  | "CUPO_COMPLETO"
  | "VENCIDA"
  | "SUSPENDIDA"
  | "SIN_CONEXION"
  | "NO_VALIDA"
  | "RESPALDO"

export interface ConsultaCreacion {
  permitida: boolean
  motivo: MotivoBloqueoCreacion | null
  cupoContratado: number
  cupoUtilizado: number
  /** yyyy-MM-dd; solo para el texto de la licencia vencida. */
  fechaFin: string | null
}

const SIN_LICENCIA: ConsultaCreacion = {
  permitida: true,
  motivo: null,
  cupoContratado: 0,
  cupoUtilizado: 0,
  fechaFin: null,
}

/** Consulta previa (Establecimiento, Regla 119): no aparta cupo; la autorización definitiva va al guardar. */
export async function consultarCreacion(): Promise<ConsultaCreacion> {
  try {
    return (await api.get(`${RUTA}/creacion`)) as unknown as ConsultaCreacion
  } catch (error) {
    // 404: la plataforma no tiene licencia configurada, como en `conCupoReservado`.
    if (isAxiosError(error) && error.response?.status === 404) return SIN_LICENCIA
    throw error
  }
}

export type FinalidadEntorno = "PRODUCCION" | "PRUEBA" | "RESPALDO"

export async function fetchEntorno(): Promise<FinalidadEntorno> {
  try {
    // En segundo plano: el aviso es opcional y un rechazo no debe mostrar un error en cada pantalla.
    const { finalidad } = (await api.get(`${RUTA}/entorno`, { background: true })) as unknown as { finalidad: FinalidadEntorno }
    return finalidad
  } catch (error) {
    if (isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0)) return "PRODUCCION"
    throw error
  }
}

export function pedirAmpliacionCupo(cupoAdicional: number, motivo: string) {
  return api.post(`${RUTA}/ampliaciones`, { CUPO_ADICIONAL: cupoAdicional, MOTIVO: motivo })
}
