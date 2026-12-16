import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import { ESTADO_POSTULACION_LABEL } from "@/features/comunicaciones/procesos/api/procesos"
import { diaMesBogota } from "@/features/comunicaciones/procesos/lib/mis-elecciones"

export const MAX_PROPUESTA = 1000
export const MAX_MOTIVO = 500
export const MAX_NOTA = 500

/** Etapas en las que una candidatura todavía se puede retirar: después ya hay resultados. */
const ETAPAS_RETIRABLES: MiProceso["etapa"][] = ["POSTULACIONES", "DECISION"]
const ESTADOS_SIN_RETIRO = ["RETIRADA", "NO_HABILITADA", "PENDIENTE", "BORRADOR"]

export interface AccionesMiProceso {
  postular: boolean
  /** Candidatura aceptada, o postulación empezada, que falta completar y presentar. */
  completar: boolean
  aceptar: boolean
  rechazar: boolean
  subsanar: boolean
  retirar: boolean
  votar: boolean
}

/** M.4.POS.2 y M.4.POS.2a: qué botones lleva cada tarjeta según el estado de la postulación y de la elección. */
export function accionesMiProceso(m: MiProceso): AccionesMiProceso {
  const estado = m.postulacionEstado
  const pendiente = estado === "PENDIENTE" && m.postulacion != null
  return {
    postular: m.puedePostular,
    completar: estado === "BORRADOR" && m.postulacion != null,
    aceptar: pendiente,
    rechazar: pendiente,
    subsanar: estado === "SUBSANACION" && m.postulacion != null,
    retirar:
      m.postulacion != null &&
      estado != null &&
      !ESTADOS_SIN_RETIRO.includes(estado) &&
      ETAPAS_RETIRABLES.includes(m.etapa) &&
      m.condicion !== "ANULADA",
    votar: votacionAbierta(m) && !m.yaVoto,
  }
}

/** Votación en curso para quien está en el padrón: etapa de decisión, sin suspender y sin cierre efectivo. */
export function votacionAbierta(m: MiProceso): boolean {
  return Boolean(m.canal) && m.enPadron && m.etapa === "DECISION" && m.condicion === "NORMAL" && !m.cerradaEn
}

/** «Mis procesos» muestra solo lo que pide una acción o explica el estado de la persona. */
export function visibleEnMisProcesos(m: MiProceso): boolean {
  const a = accionesMiProceso(m)
  const postulacionVigente = m.postulacionEstado != null && m.postulacionEstado !== "RETIRADA"
  return a.postular || postulacionVigente || a.votar
}

/** POS.6a: el back avisa con `hayVotos` si la elección ya recibió votos; retirar avisa entonces al Administrador. */
export function retiroConVotos(m: MiProceso): boolean {
  return m.hayVotos === true
}

export function plazoVencido(hasta: string | null | undefined, ahora = Date.now()): boolean {
  return hasta != null && Date.parse(hasta) < ahora
}

/** La postulación de un estudiante exige la autorización de su acudiente (el menor no se postula solo). */
export function requiereAutorizacion(postulanteEsEstudiante: boolean): boolean {
  return postulanteEsEstudiante
}

export interface ValoresPostulacion {
  propuesta: string
  acepta: boolean
  documentos: number
  autorizaciones: number
}

/** Qué falta para presentar la postulación; vacío = se puede presentar. */
export function faltantesPostulacion(v: ValoresPostulacion, exigeAutorizacion: boolean): string[] {
  const faltan: string[] = []
  if (!v.propuesta.trim()) faltan.push("Propuesta o presentación")
  if (v.documentos === 0) faltan.push("Documentos exigidos")
  if (exigeAutorizacion && v.autorizaciones === 0) faltan.push("Autorización del acudiente")
  if (!v.acepta) faltan.push("Aceptación")
  return faltan
}

export function faltantesSubsanacion(requisitos: { requisito: string; adjunto: boolean }[], vencido: boolean): string[] {
  if (vencido) return ["Plazo vencido"]
  return requisitos.filter((r) => !r.adjunto).map((r) => r.requisito)
}

/** Línea gris bajo el nombre de la tarjeta, según el estado de la postulación. */
export function subtituloMiProceso(m: MiProceso): string | null {
  const dia = (iso: string | null | undefined) => (iso ? diaMesBogota(new Date(iso)) : null)
  if (m.postulacionEstado === "PENDIENTE") return "Pendiente de aceptación de su candidatura"
  if (m.postulacionEstado === "SUBSANACION") return `Subsanación hasta ${dia(m.subsanarHasta) ?? "—"}`
  if (m.postulacionEstado === "PRESENTADA" && !m.puedePostular) return `Revisión hasta ${dia(m.postulacionHasta) ?? "—"}`
  if (m.puedePostular) return `Postulaciones abiertas hasta ${dia(m.postulacionHasta) ?? "—"}`
  return null
}

export function cierreCorto(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  const hora = d.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota" })
  return `${diaMesBogota(d)} ${hora}`
}

export const etiquetaPostulacion = (m: MiProceso) =>
  m.postulacionEstado ? ESTADO_POSTULACION_LABEL[m.postulacionEstado] : null

/** «Personero estudiantil 2027 (votación suspendida)» → «Personero estudiantil»: el modal de retiro y el tarjetón nombran el cargo sin el año. */
export const sinAnio = (nombre: string) =>
  nombre.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+\d{4}$/, "")

export function textoConfirmacionVoto(candidato: string | null): string {
  return `Confirme su voto: ${candidato ?? "Voto en blanco"}. No podrá modificarlo.`
}

export function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("")
}
