import type { ReporteConversacion } from "@/features/comunicaciones/chat/api/use-moderacion"
import { abreviarNombre } from "@/features/comunicaciones/chat/lib/asunto"
import { horaVistaPrevia } from "@/features/comunicaciones/chat/lib/vista-previa"

/**
 * Conversaciones reportadas en la bandeja del Supervisor de sede (M.2.BAN.2a): sin las que eliminó de su
 * bandeja, de la de actividad más reciente a la más antigua (último mensaje o, sin mensajes, el reporte).
 */
export function reportesEnBandeja(reportes: ReporteConversacion[]): ReporteConversacion[] {
  const momento = (r: ReporteConversacion) => new Date(r.ultimoMensajeEn ?? r.fecha).getTime() || 0
  return reportes.filter((r) => !r.oculto).sort((a, b) => momento(b) - momento(a))
}

/** Línea de la fila como en la bandeja (M.2.BAN.1): "P. Gil · 09:15"; sin mensajes, quien reportó. */
export function lineaReporte(r: ReporteConversacion, ahora: Date = new Date()): string {
  if (r.ultimoMensajeEn && r.ultimoMensajeAutor) {
    return `${abreviarNombre(r.ultimoMensajeAutor)} · ${horaVistaPrevia(r.ultimoMensajeEn, ahora)}`
  }
  return `Reportada por ${abreviarNombre(r.reportante)} · ${horaVistaPrevia(r.fecha, ahora)}`
}
