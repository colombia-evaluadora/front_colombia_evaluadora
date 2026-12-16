/**
 * Soportes subidos con `POST /files/eval-col/evaluacion-desempeno/soporte` (paso 1, un archivo por llamada): id →
 * nombre. Los formularios mandan después sus ids (`SOPORTES`, `ARCHIVOS`) en JSON, como el back (patrón de
 * Convivencia). El paso 1 solo mira el tamaño; cada formulario valida sus tipos (PDF e imágenes en excluir,
 * reincorporar y anular por autoridad; sin ejecutables en las evidencias).
 */
const subidos = new Map<number, string>()
let siguiente = 90_000

export const MAX_MB_SOPORTE = 10

export function registrarSoporte(nombre: string): number {
  const id = siguiente++
  subidos.set(id, nombre)
  return id
}

export interface SoporteSubido {
  id: number
  nombre: string
}

/** Ids subidos antes, de `min` a `max`; devuelve sus archivos o el mensaje de error. */
export function soportesDe(ids: unknown, min: number, max: number, vacio = "Adjunte al menos un soporte."): { archivos: SoporteSubido[] } | { error: string } {
  const lista = Array.isArray(ids) ? ids.map(Number) : []
  if (lista.length < min) return { error: vacio }
  if (lista.length > max) return { error: `Puede adjuntar hasta ${max} archivos.` }
  const archivos = lista.map((id) => ({ id, nombre: subidos.get(id) }))
  if (archivos.some((a) => a.nombre == null)) return { error: "Un soporte no se subió correctamente: vuelva a adjuntarlo." }
  return { archivos: archivos as SoporteSubido[] }
}

/** El primer archivo que no es PDF ni imagen, con su mensaje; null si todos lo son. */
export const noPdfNiImagen = (archivos: SoporteSubido[]) => {
  const malo = archivos.find((a) => !/\.(pdf|png|jpe?g)$/i.test(a.nombre))
  return malo ? `${malo.nombre} no es un PDF ni una imagen.` : null
}
