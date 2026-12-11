import { env } from "@/config/env"

/**
 * Equipo de votación del puesto (M.4.PUE.8), página pública `/puesto`. No hay sesión personal: el equipo
 * se activa con el código de un solo uso que dicta el jurado y desde ahí lo identifica un token opaco que
 * manda en `X-Equipo-Token` (el servidor guarda solo su hash). Se usa `fetch` directo, no el cliente
 * `api`: un 401 aquí es «equipo retirado», no «sesión vencida», y no debe llevar Bearer ni toasts globales.
 *
 * El token se guarda en `localStorage`. La regla de CLAUDE.md (token solo en memoria) es para la sesión
 * de una PERSONA; este token es del aparato: sobrevivir a una recarga es justo lo que se necesita (el
 * equipo queda en la mesa toda la jornada), no da acceso a datos de nadie y el jurado lo invalida al
 * retirar el equipo o cerrar el puesto.
 */
const BASE = `${env.API_URL}/comms/puesto-equipo`
export const CLAVE_TOKEN_EQUIPO = "puesto-equipo-token"

export interface CandidatoTarjeton {
  id: number
  nombre: string
  numero: string
  lema: string
  fotoUrl: string | null
}

export interface Tarjeton {
  eleccion: string
  minimo: number
  maximo: number
  votoEnBlanco: boolean
  candidatos: CandidatoTarjeton[]
}

export interface EstadoEquipo {
  numero: number
  puesto: string
  lugar: string
  institucion: string | null
  /** Nombre de la elección del puesto (también en ESPERA). */
  eleccion: string
  estado: "ESPERA" | "HABILITADO"
  tarjeton: Tarjeton | null
}

export interface ComprobanteEquipo {
  eleccion: string
  puesto: string
  equipo: number
  registradoEn: string
}

/** Error del servidor con su estado HTTP (401 = el equipo ya no está activo). */
export class ErrorEquipo extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const leerTokenEquipo = () => (typeof localStorage === "undefined" ? null : localStorage.getItem(CLAVE_TOKEN_EQUIPO))
export const guardarTokenEquipo = (token: string) => localStorage.setItem(CLAVE_TOKEN_EQUIPO, token)
export const borrarTokenEquipo = () => localStorage.removeItem(CLAVE_TOKEN_EQUIPO)

async function llamar<T>(ruta: string, init: RequestInit, token?: string | null): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" }
  if (init.body) headers["Content-Type"] = "application/json"
  if (token) headers["X-Equipo-Token"] = token
  const res = await fetch(`${BASE}${ruta}`, { ...init, headers, credentials: "omit", cache: "no-store" })
  const cuerpo = (await res.json().catch(() => null)) as { rows?: T[]; message?: string } | null
  if (!res.ok) {
    throw new ErrorEquipo(res.status, cuerpo?.message || "No se pudo completar la operación. Intente de nuevo.")
  }
  return cuerpo?.rows?.[0] as T
}

export const activarEquipo = (codigo: string) =>
  llamar<{ token: string; estado: EstadoEquipo }>("/activar", { method: "POST", body: JSON.stringify({ CODIGO: codigo }) })

export const estadoEquipo = (token: string) => llamar<EstadoEquipo>("/estado", { method: "GET" }, token)

/** `candidato` null = voto en blanco. Reintentar es seguro: el servidor no suma un segundo voto. */
export const votarEnEquipo = (token: string, candidato: number | null) =>
  llamar<ComprobanteEquipo>(
    "/votar",
    { method: "POST", body: JSON.stringify(candidato == null ? { EN_BLANCO: "S" } : { FK_CANDIDATO: candidato }) },
    token,
  )
