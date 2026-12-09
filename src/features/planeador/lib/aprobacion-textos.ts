import type { SolicitudAprobacion, SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { tituloDecisionNotas } from "@/features/planeador/lib/aprobacion-recuperacion"

export type Rechazo = { modo: "correccion" } | { modo: "fila"; solicitud: SolicitudEstudiante } | { modo: "todo" }

/** `{actividad} · {grado} {grupo}`, y en una corrección de resultado el instrumento. */
export function tituloRevision(s: SolicitudAprobacion | undefined, instrumento: string | null | undefined): string {
  if (!s) return "Aprobación de cambios"
  return `${s.actividad} · ${s.grado} ${s.grupo}${instrumento ? ` · ${instrumento}` : ""}`
}

export function chipRevision(s: Pick<SolicitudAprobacion, "nivel" | "enfoque"> | undefined): string {
  if (!s?.nivel || !s.enfoque) return ""
  return `Nivel: ${s.nivel} · Enfoque: ${s.enfoque === "FORMATIVO" ? "Formativo" : "Evaluativo"}`
}

export function contarAprobadas(solicitudes: SolicitudEstudiante[]): number {
  return solicitudes.filter((s) => s.estado === "APROBADA").length
}

export function tituloRechazo(rechazo: Rechazo | null, porResolver: number): string {
  if (rechazo?.modo === "todo") return tituloDecisionNotas("rechazar", porResolver)
  return rechazo?.modo === "fila" ? "Rechazar la nota" : "Rechazar la corrección"
}

export function placeholderRechazo(rechazo: Rechazo | null): string {
  if (rechazo?.modo === "todo") return "Un solo motivo para todas; el Responsable de enseñanza lo ve en cada una"
  return `Explique al Responsable de enseñanza por qué no se aprueba ${rechazo?.modo === "fila" ? "la nota" : "la corrección"}`
}

export function avisoNotasResueltas(decision: "aprobar" | "rechazar", n: number): string {
  const verbo = decision === "aprobar" ? "aprobad" : "rechazad"
  return n === 1 ? `Nota ${verbo}a.` : `${n} notas ${verbo}as.`
}
