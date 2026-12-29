// Preferencia de cada navegador; si el almacenamiento no está disponible, «Todos los niveles».
const clave = (usuarioId: string | undefined) => `planeador-nivel:${usuarioId ?? ""}`

export function leerNivel(usuarioId: string | undefined): number | undefined {
  try {
    const nivel = Number(localStorage.getItem(clave(usuarioId)))
    return nivel > 0 ? nivel : undefined
  } catch {
    return undefined
  }
}

export function recordarNivel(usuarioId: string | undefined, nivel: number | undefined): void {
  try {
    if (nivel == null) localStorage.removeItem(clave(usuarioId))
    else localStorage.setItem(clave(usuarioId), String(nivel))
  } catch {
    // Sin almacenamiento no se recuerda.
  }
}
