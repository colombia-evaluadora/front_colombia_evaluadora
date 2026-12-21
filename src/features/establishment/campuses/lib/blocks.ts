/**
 * Bloqueos que el SSO manda como un solo mensaje (409). Se separan para mostrar en el modal el nombre en
 * negrita y una dependencia por viñeta. Si el texto no coincide, se muestra el mensaje tal cual.
 */

/** «No se puede inactivar la sede Sede 2 porque tiene períodos académicos en Inscripciones o Abiertos: A; B.» */
export interface StatusBlock {
  campus: string
  periods: string[]
}

const PATRON_INACTIVAR =
  /^No se puede inactivar la sede (.+?) porque tiene períodos académicos en Inscripciones o Abiertos:\s*([\s\S]+?)\.?$/

export function parseStatusBlock(message: string): StatusBlock | null {
  const m = PATRON_INACTIVAR.exec(message.trim())
  if (!m) return null
  return { campus: m[1], periods: splitItems(m[2]) }
}

/** «No se puede eliminar la especialidad X porque la usan: A; B. Puede inactivarla.» */
export interface SpecialtyBlock {
  specialty: string
  items: string[]
  closing: string
}

const PATRON_ESPECIALIDAD = /^No se puede eliminar la especialidad (.+?) porque la usan:\s*([\s\S]+?)\.\s+(Puede inactivarla\.?)$/

export function parseSpecialtyBlock(message: string): SpecialtyBlock | null {
  const m = PATRON_ESPECIALIDAD.exec(message.trim())
  if (!m) return null
  return { specialty: m[1], items: splitItems(m[2]), closing: m[3].endsWith(".") ? m[3] : `${m[3]}.` }
}

function splitItems(detail: string): string[] {
  return detail
    .split("; ")
    .map((s) => s.trim())
    .filter(Boolean)
}
