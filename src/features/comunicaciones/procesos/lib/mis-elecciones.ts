import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"

const ZONA = "America/Bogota"

export type EstadoVotacion = "ABIERTA" | "SUSPENDIDA" | "CERRADA"

export const ESTADO_VOTACION: Record<EstadoVotacion, { label: string; color: "success" | "warning" | "neutral" }> = {
  ABIERTA: { label: "Abierta", color: "success" },
  SUSPENDIDA: { label: "Suspendida", color: "warning" },
  CERRADA: { label: "Cerrada", color: "neutral" },
}

export function estadoVotacion(m: MiProceso): EstadoVotacion {
  if (m.condicion === "SUSPENDIDA") return "SUSPENDIDA"
  return m.etapa === "DECISION" && m.condicion === "NORMAL" && !m.cerradaEn ? "ABIERTA" : "CERRADA"
}

/** Todas las votaciones de procesos son secretas; las de comité (VALORACION_COMITE) son nominales. */
export const modalidadVotacion = (m: MiProceso) => (m.metodo === "VALORACION_COMITE" ? "Votación nominal" : "Votación secreta")

export const horaBogota = (d: Date) =>
  d
    .toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: ZONA })
    .replace(/[\u00a0\u202f]/g, " ")
const partesBogota = (d: Date) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "numeric", year: "numeric", timeZone: ZONA })
      .formatToParts(d)
      .map((x) => [x.type, x.value.padStart(2, "0")]),
  )
  return { dia: p.day, mes: p.month, anio: p.year }
}

export const diaMesBogota = (d: Date) => {
  const { dia, mes } = partesBogota(d)
  return `${dia}/${mes}`
}
export const diaMesAnioBogota = (d: Date) => `${diaMesBogota(d)}/${partesBogota(d).anio}`

/** «12/11/2026 · 3:00 p. m.» con `conAnio` (portal); sin él, «12/11 3:00 p. m.». */
export function cierreVotacion(m: MiProceso, conAnio = false) {
  if (estadoVotacion(m) === "SUSPENDIDA") return "Por definir"
  const iso = m.cerradaEn ?? m.votacionCierre
  if (!iso) return "—"
  const d = new Date(iso)
  return conAnio ? `${diaMesAnioBogota(d)} · ${horaBogota(d)}` : `${diaMesBogota(d)} ${horaBogota(d)}`
}

export function participacionVotacion(m: MiProceso) {
  if (m.yaVoto) return "Voto recibido"
  return estadoVotacion(m) === "CERRADA" ? "No participó" : "Aún no ha votado"
}
