/**
 * Un solo «Guardado en este equipo…» por guardado. Lo muestra la pantalla (aviso propio) o, si
 * la pantalla no lo hace, el aviso general de \`query-client\` (toast). La pantalla marca que ya
 * avisó (\`resolveSuccessMessage\` ve el texto) y el general, que espera un instante, no repite.
 */
export const QUEUED_MESSAGE = "Guardado en este equipo. Se enviará cuando haya conexión."

let ultimoAviso = 0

export function marcarSiAvisoCola(mensaje: string): void {
  if (mensaje === QUEUED_MESSAGE) ultimoAviso = Date.now()
}

/** ¿La pantalla ya avisó del cambio en cola hace instantes? */
export function avisoColaReciente(ventanaMs = 1500): boolean {
  return Date.now() - ultimoAviso < ventanaMs
}
