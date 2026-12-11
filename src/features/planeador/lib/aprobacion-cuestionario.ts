import type { SolicitudAprobacion, SolicitudEstudiante, ValorSolicitud } from "@/features/planeador/api/types/aprobacion"
import { etiquetaNota, etiquetaTotalPropuesto } from "@/features/planeador/lib/aprobacion-correccion"
import { NOMBRE_INSTRUMENTO_CUESTIONARIO } from "@/features/planeador/lib/cuestionario-validaciones"

export const TABLA_CUESTIONARIO_RESULTADO = "TCUESTIONARIO_RESULTADO"

export const esSolicitudCuestionario = (s: Pick<SolicitudEstudiante, "tablaObjeto">): boolean =>
  s.tablaObjeto === TABLA_CUESTIONARIO_RESULTADO

export const esRevisionCuestionario = (solicitud: Pick<SolicitudAprobacion, "solicitudes"> | undefined): boolean =>
  solicitud?.solicitudes.some(esSolicitudCuestionario) === true

const notaCorta = (v: ValorSolicitud | null | undefined): string =>
  v ? etiquetaNota({ nota: v.nota ?? null, porcentaje: v.porcentaje ?? null, valoracion: v.valoracion ?? null }) : "—"

export const resultadoAnteriorCuestionario = (s: SolicitudEstudiante): string =>
  s.primeraIncorporacion ? "—" : notaCorta(s.anterior)

/** Solo el nuevo en la primera incorporación; «8,6 → 6,4» en una corrección. */
export function resultadoPropuestoCuestionario(s: SolicitudEstudiante): { anterior: string | null; nuevo: string } {
  const nuevo = s.propuesto?.eliminar === true ? etiquetaTotalPropuesto(s.propuesto) : notaCorta(s.propuesto)
  return { anterior: s.primeraIncorporacion ? null : resultadoAnteriorCuestionario(s), nuevo }
}

export function intentoCuestionario(s: SolicitudEstudiante): string {
  const c = s.cuestionario
  if (!c || c.esAlternativa || c.intento == null) return "Medio alternativo"
  if (c.numeroVersion != null) return `Intento ${c.intento} · versión ${c.numeroVersion}`
  return c.versionAlternativa ? `Intento ${c.intento} · versión alternativa` : `Intento ${c.intento}`
}

export const motivoCuestionario = (s: SolicitudEstudiante): string =>
  s.primeraIncorporacion ? "Primera incorporación" : "Corrección"

/** «Período 1 No calificable»; sin esa marca, solo el período. */
export const contextoCuestionario = (solicitud: Pick<SolicitudAprobacion, "periodo" | "periodoCalificable">): string =>
  `${NOMBRE_INSTRUMENTO_CUESTIONARIO} · ${solicitud.periodo}${solicitud.periodoCalificable ? "" : " No calificable"}`

/** `{actividad} · {grado} {grupo} · {asignatura}`; la pantalla le agrega «› Aprobación». */
export const tituloAprobacionCuestionario = (s: Pick<SolicitudAprobacion, "actividad" | "grado" | "grupo" | "asignatura">): string =>
  `${s.actividad} · ${s.grado} ${s.grupo} · ${s.asignatura}`

/** `{responsable} · {grupo} · {asignatura} · Cuestionario · N por decidir · dd/MM/yyyy` */
export const lineaSolicitudesCuestionario = (
  s: Pick<SolicitudAprobacion, "solicitante" | "grado" | "grupo" | "asignatura" | "porDecidir">,
  fecha: string,
): string => `${s.solicitante || "Sin registro"} · ${s.grado} ${s.grupo} · ${s.asignatura} · Cuestionario · ${s.porDecidir} por decidir · ${fecha}`

const solicitudes = (n: number): string => (n === 1 ? "1 solicitud" : `${n} solicitudes`)

export const tituloDecisionCuestionario = (decision: "aprobar" | "rechazar", n: number): string =>
  `${decision === "aprobar" ? "Aprobar" : "Rechazar"} ${solicitudes(n)}`

export function textoAprobarCuestionario(n: number): string {
  return n === 1
    ? "Se aprobará la solicitud que sigue por decidir. El resultado se aplica y se publica desde ese momento."
    : `Se aprobarán las ${n} solicitudes que siguen por decidir. Cada resultado se aplica y se publica desde ese momento.`
}

export function textoRechazarCuestionario(n: number): string {
  const vigente = n === 1 ? "el resultado vigente del estudiante" : "el resultado vigente de cada estudiante"
  return `Se conservará ${vigente} y no se reabrirán oportunidades. Lo que registró el Responsable de enseñanza no se borra.`
}

export const placeholderRechazoCuestionario = (n: number): string =>
  n === 1
    ? "Explique al Responsable de enseñanza por qué no se aprueba el resultado"
    : "Un solo motivo para todas; el Responsable de enseñanza lo ve en cada una"

export function avisoSolicitudesResueltas(decision: "aprobar" | "rechazar", n: number): string {
  const verbo = decision === "aprobar" ? "aprobad" : "rechazad"
  return n === 1 ? `Solicitud ${verbo}a.` : `${n} solicitudes ${verbo}as.`
}
