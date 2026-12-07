/** «Lo que leyó hace poco» del inicio: en este navegador, por persona, los últimos artículos abiertos. */

const MAX = 5
const clave = (email: string) => `ayuda:recientes:${email}`

export interface Reciente {
  modulo: string
  articulo: string
}

export function leerRecientes(email: string | undefined): Reciente[] {
  if (!email) return []
  try {
    const v = JSON.parse(localStorage.getItem(clave(email)) ?? "[]")
    return Array.isArray(v) ? v.filter((r) => r && typeof r.modulo === "string" && typeof r.articulo === "string") : []
  } catch {
    return []
  }
}

export function anotarReciente(email: string | undefined, r: Reciente) {
  if (!email) return
  const resto = leerRecientes(email).filter((x) => x.modulo !== r.modulo || x.articulo !== r.articulo)
  try {
    localStorage.setItem(clave(email), JSON.stringify([r, ...resto].slice(0, MAX)))
  } catch {
    // Sin espacio o en modo privado: la lista es solo una ayuda.
  }
}
