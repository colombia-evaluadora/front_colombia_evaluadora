/** Regla 27: la sesión se cierra tras 30 minutos sin actividad, con aviso 2 minutos antes. */
export const INACTIVIDAD_MS = 30 * 60 * 1000
export const AVISO_MS = 2 * 60 * 1000

/** La actividad de cualquier pestaña cuenta: se comparte por localStorage. */
export const CLAVE_ACTIVIDAD = "ce:ultima-actividad"
/**
 * Marca que deja la pestaña que cerró la sesión por inactividad. Las demás la
 * ven por el evento `storage` y se van al login en vez de quedarse con el
 * aviso abierto sobre una sesión que ya no existe (el `POST /auth/logout`
 * revoca la familia y borra la cookie `sso_refresh` de TODAS las pestañas).
 */
export const CLAVE_CIERRE = "ce:sesion-cerrada"

/**
 * auth-center también cierra la sesión tras 30 minutos sin renovarla (Regla 27, `session_idle`), y el
 * token de acceso dura 60: quien trabaja sin pausa renovaría solo al vencer el token, ya pasado el corte.
 * Con actividad, la sesión se renueva en el servidor a lo sumo cada 2 minutos (todas las pestañas
 * comparten la marca). El aviso cuenta desde la más antigua entre actividad y latido, que es lo que
 * aplica el servidor: con 2 minutos, la sesión se cierra entre 28 y 30 minutos después de la última
 * actividad real, como pide la Regla 27.
 */
export const LATIDO_MS = 2 * 60 * 1000
export const CLAVE_LATIDO = "ce:ultimo-latido"

/** ¿Toca renovar la sesión en el servidor por la actividad reciente? */
export function tocaLatido(ahora: number, ultimoLatido: number): boolean {
  return ahora - ultimoLatido >= LATIDO_MS
}

export type FaseInactividad = "activo" | "aviso" | "expirado"

/** Fase según el tiempo sin actividad y cuánto falta para el cierre. */
export function calcularFase(ahora: number, ultimaActividad: number): { fase: FaseInactividad; restanteMs: number } {
  const inactivo = Math.max(0, ahora - ultimaActividad)
  const restanteMs = Math.max(0, INACTIVIDAD_MS - inactivo)
  if (restanteMs === 0) return { fase: "expirado", restanteMs }
  if (restanteMs <= AVISO_MS) return { fase: "aviso", restanteMs }
  return { fase: "activo", restanteMs }
}

/** Texto de la regla 27; los minutos se redondean hacia arriba. */
export function mensajeInactividad(restanteMs: number): string {
  const minutos = Math.max(1, Math.ceil(restanteMs / 60_000))
  return `Su sesión se cerrará en ${minutos} ${minutos === 1 ? "minuto" : "minutos"} por inactividad. Lo que no haya guardado se perderá.`
}
