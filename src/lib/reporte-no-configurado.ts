import { useSyncExternalStore } from "react"

/**
 * Reporte sin configurar (patrón P.10, Configuración de Reportes, Regla 13). El reporting-service responde 409 con
 * «[Documento] no está configurado. Pida al Administrador que lo registre y lo active en Configuración de
 * Reportes.»; `report-client` lo publica aquí y `AvisoReporteNoConfigurado` (montado en el layout) lo muestra como
 * modal de bloqueo con «Entendido». `notify` no repite ese mismo mensaje como aviso breve.
 */
const PATRON = /no está configurad[oa]\. Pida al (?:Superadministrador|Administrador)/

let mensaje: string | null = null
const oyentes = new Set<() => void>()
const emitir = () => oyentes.forEach((o) => o())

export function esReporteNoConfigurado(texto: unknown): texto is string {
  return typeof texto === "string" && PATRON.test(texto)
}

/** Si el texto es el del 409 de reporte sin configurar, abre el modal y devuelve `true`. */
export function avisarSiReporteNoConfigurado(texto: unknown): boolean {
  if (!esReporteNoConfigurado(texto)) return false
  mensaje = texto
  emitir()
  return true
}

export function cerrarAvisoReporteNoConfigurado() {
  mensaje = null
  emitir()
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

export function useReporteNoConfigurado(): string | null {
  return useSyncExternalStore(suscribir, () => mensaje, () => null)
}
