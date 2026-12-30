/** Al cambiar el valor guardado, lo adopta solo si no hay texto propio sin guardar. */
export function resincronizarTexto(escrito: string, anterior: string, guardado: string): string {
  return escrito === anterior || escrito.trim() === guardado ? guardado : escrito
}
