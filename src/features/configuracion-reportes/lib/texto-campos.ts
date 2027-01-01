import type { CampoDocumento } from "@/features/configuracion-reportes/api/types"

export const MIN_TEXTO = 20
export const MAX_TEXTO = 2000

export type Trozo = { tipo: "texto"; valor: string } | { tipo: "campo"; valor: string }

const PATRON_CAMPO = /\[([^[\]\n]+)\]/g

export const textoDeCampo = (etiqueta: string) => `[${etiqueta}]`

/** Parte el texto en trozos: solo los `[Campo]` que el documento ofrece se vuelven etiqueta; cualquier otro corchete queda como texto. */
export function partirTexto(texto: string, campos: readonly CampoDocumento[]): Trozo[] {
  const conocidos = new Set(campos.map((c) => c.etiqueta))
  const trozos: Trozo[] = []
  let desde = 0
  for (const m of texto.matchAll(PATRON_CAMPO)) {
    if (!conocidos.has(m[1])) continue
    if (m.index > desde) trozos.push({ tipo: "texto", valor: texto.slice(desde, m.index) })
    trozos.push({ tipo: "campo", valor: m[1] })
    desde = m.index + m[0].length
  }
  if (desde < texto.length) trozos.push({ tipo: "texto", valor: texto.slice(desde) })
  return trozos
}

export const etiquetasObligatorias = (campos: readonly CampoDocumento[]) => campos.filter((c) => c.obligatorio).map((c) => c.etiqueta)

/** Obligatorios que el texto ya no trae, en el orden de la plantilla base (el primero es el que nombra el back). */
export const camposFaltantes = (texto: string, campos: readonly CampoDocumento[]) =>
  etiquetasObligatorias(campos).filter((e) => !texto.includes(textoDeCampo(e)))

/** Caracteres como los cuenta la base (`char_length`): un emoji vale uno, no dos. */
export const contarCaracteres = (texto: string) => [...texto].length

/** Lo que va entre corchetes y no es un campo del documento: saldría tal cual en el PDF. Sin repetir. */
export function camposDesconocidos(texto: string, campos: readonly CampoDocumento[]): string[] {
  const conocidos = new Set(campos.map((c) => c.etiqueta))
  const entreCorchetes = [...texto.matchAll(/\[([^[\]]*)\]/g)].map((m) => m[1])
  return [...new Set(entreCorchetes)].filter((e) => !conocidos.has(e))
}

/** Mismas reglas, orden y mensajes que el back (V830.4): largo 20-2000, obligatorios (Regla 2) y campos que no existen. */
export function validarTexto(texto: string, campos: readonly CampoDocumento[]): string | null {
  if (contarCaracteres(texto.trim()) < MIN_TEXTO || contarCaracteres(texto) > MAX_TEXTO) {
    return `El texto debe tener entre ${MIN_TEXTO} y ${MAX_TEXTO} caracteres.`
  }
  const [falta] = camposFaltantes(texto, campos)
  if (falta) return `El texto debe incluir el campo ${textoDeCampo(falta)}.`
  const sobran = camposDesconocidos(texto, campos).map(textoDeCampo)
  if (sobran.length === 0) return null
  return sobran.length === 1
    ? `El campo ${sobran[0]} no existe en este documento.`
    : `Estos campos no existen en el documento: ${sobran.join(", ")}.`
}

/** El rechazo del back sobre el texto se muestra en el campo, no solo en el banner. */
export const esErrorDeTexto = (mensaje: string | null | undefined) =>
  /^(El texto debe|El campo \[|Estos campos no existen)/.test(mensaje ?? "")

/** «Estudiante y Documento del estudiante», «A, B y C»: para la nota bajo el editor. */
export function unirEtiquetas(etiquetas: readonly string[]): string {
  if (etiquetas.length < 2) return etiquetas.join("")
  return `${etiquetas.slice(0, -1).join(", ")} y ${etiquetas[etiquetas.length - 1]}`
}
