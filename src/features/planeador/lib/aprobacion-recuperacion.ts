import type { ModoCalculoSolicitud, NotaSolicitud, SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { formatoNotaUnDecimal } from "@/features/planeador/lib/formato-resultados"

export const TIPO_REFUERZO = "RECUPERACION_REFUERZO"

const ROTULO_TIPO: Record<string, string> = {
  RECUPERACION_HABILITACION: "Habilitación de nota final",
  RECUPERACION_NIVELACION_PERIODO: "Nivelación de período",
  RECUPERACION_REFUERZO: "Refuerzo",
}

/** «Recuperación · Refuerzo»; un tipo nuevo cae al texto del back tras « - ». */
export function tipoLegibleSolicitud(tipo: string, tipoNombre: string): string {
  const rotulo = ROTULO_TIPO[tipo]
  if (rotulo) return `Recuperación · ${rotulo}`
  const [prefijo, ...resto] = tipoNombre.split(" - ")
  return resto.length > 0 ? `${prefijo} · ${resto.join(" - ")}` : tipoNombre
}

export function badgePorDecidir(porDecidir: number, total: number): { texto: string; pendiente: boolean } {
  return porDecidir > 0
    ? { texto: `${porDecidir} de ${total} por decidir`, pendiente: true }
    : { texto: "Sin notas por decidir", pendiente: false }
}

export function porDecidir(solicitudes: SolicitudEstudiante[]): SolicitudEstudiante[] {
  return solicitudes.filter((s) => s.estado === "PENDIENTE")
}

/** La nota sobre la que calcula el back; `anterior` solo si no la manda. */
export function notaFinalOriginal(
  s: Pick<SolicitudEstudiante, "anterior" | "propuesto">,
): NotaSolicitud | null | undefined {
  return s.propuesto?.notaOriginal ?? s.anterior?.notaFinal ?? s.anterior?.notaOriginal
}

function descripcionModo(modo: ModoCalculoSolicitud): string | null {
  if (modo.aplicacion === "REEMPLAZAR") return "Reemplazar (la nota de recuperación sustituye a la original)"
  if (modo.calculo === "PONDERADO" && modo.ponderacion != null) {
    return `Ponderar (${100 - modo.ponderacion} % la nota original y ${modo.ponderacion} % la de recuperación)`
  }
  if (modo.calculo === "PONDERADO") return "Ponderar la nota original y la de recuperación"
  if (modo.calculo === "PROMEDIADO") return "Promediar la nota original y la de recuperación"
  return null
}

/** Sin modo conocido no se inventa texto: devuelve null. */
export function textoModoCalculo(modo: ModoCalculoSolicitud | null, esRefuerzo: boolean): string | null {
  const base = modo && descripcionModo(modo)
  if (!modo || !base) return null
  const tope = modo.notaMaxima != null ? `, con ${formatoNotaUnDecimal(modo.notaMaxima)} como tope` : ""
  const destino = esRefuerzo ? "al resultado de la actividad original" : "a la Nota final"
  return `Modo de cálculo: ${base}${tope}. Cada nota se aplica ${destino} al aprobarla.`
}

function notas(n: number): string {
  return n === 1 ? "1 nota" : `${n} notas`
}

export function tituloDecisionNotas(decision: "aprobar" | "rechazar", n: number): string {
  return `${decision === "aprobar" ? "Aprobar" : "Rechazar"} ${notas(n)}`
}

export function textoAprobarNotas(n: number, aprobadas: number, esRefuerzo: boolean): string {
  const sujeto = n === 1 ? "Se aprobará la nota que sigue por decidir." : `Se aprobarán las ${n} notas que siguen por decidir.`
  const destino = esRefuerzo ? "al resultado de la actividad original" : "a la Nota final"
  const aplica = `${n === 1 ? "La nota se aplica" : "Cada nota se aplica"} ${destino} desde ese momento`
  if (aprobadas === 0) return `${sujeto} ${aplica}.`
  return `${sujeto} ${aplica}; ${aprobadas === 1 ? "la ya aprobada no cambia" : "las ya aprobadas no cambian"}.`
}

export function textoRechazarNotas(n: number): string {
  const sujeto =
    n === 1
      ? "La nota que sigue por decidir no se integrará a los cálculos"
      : `Las ${n} notas que siguen por decidir no se integrarán a los cálculos`
  return `${sujeto} y seguirá vigente el valor anterior. Lo que registró el Responsable de enseñanza no se borra. El rechazo es final: si hace falta, hace una corrección nueva, que crea otra solicitud.`
}
