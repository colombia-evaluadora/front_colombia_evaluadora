import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"

/** Plural en minúscula de un rótulo ("DBA" se conserva: sigla). */
export function pluralRotuloTexto(rotulo: string): string {
  const plural = pluralizarRotulo(rotulo)
  return /^[A-Z0-9]+$/.test(plural) ? plural : plural.toLowerCase()
}

/** Primera letra en mayúscula. */
export function capitalizar(texto: string): string {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : texto
}

/** "Propósitos e imprescindibles": la conjunción es "e" ante palabra que empieza por i (no "hie"). */
export function unirRotulosPlurales(nivel1: string, nivel2: string): string {
  const a = capitalizar(pluralRotuloTexto(nivel1))
  const b = pluralRotuloTexto(nivel2)
  const sinTilde = b.normalize("NFD").replace(/[̀-ͯ]/g, "")
  const e = /^(i|hi(?!e))/.test(sinTilde) ? "e" : "y"
  return `${a} ${e} ${b}`
}

/** "Registrados: X de Y"; sin total, solo X. */
export function textoRegistrados(registrados: number | null | undefined, total: number | null | undefined): string {
  const x = registrados ?? 0
  return total == null ? `Registrados: ${x}` : `Registrados: ${x} de ${total}`
}

/** «9 de 10»; sin captura en la lista de cotejo, una raya. */
export const textoItemsCumplidos = (cumplidos?: number | null, total?: number | null): string =>
  total == null ? "—" : `${cumplidos ?? 0} de ${total}`

const puntaje = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 })

/** «Alto · 30»: nivel elegido y su puntaje; sin elegir, una raya. */
export const textoCriterio = (c?: { nivel?: string | null; puntaje?: number | null }): string =>
  [c?.nivel, c?.puntaje == null ? null : puntaje.format(c.puntaje)].filter(Boolean).join(" · ") || "—"
