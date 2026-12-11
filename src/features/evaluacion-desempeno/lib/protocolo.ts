/**
 * Reglas del protocolo de evaluación (informe, Sección 8.1; guía D.5.PRO.2). El formulario avisa antes de guardar
 * y el back las vuelve a validar (el mock usa estas mismas).
 */
import type { Competencia, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"

export const MAXIMO_COMPETENCIAS = 50

/**
 * «Un protocolo solo es válido si, para cada tipo de evaluado, tiene al menos una competencia funcional y una
 * comportamental.» Se exige a los tipos que el protocolo cubre (los que aparecen en algún «Aplica a»).
 * Devuelve los tipos que no cumplen, con lo que les falta.
 */
export function tiposIncompletos(competencias: Competencia[]): { tipo: TipoEvaluado; falta: "FUNCIONAL" | "COMPORTAMENTAL" }[] {
  const cubiertos = new Set(competencias.flatMap((c) => c.aplicaA))
  const faltan: { tipo: TipoEvaluado; falta: "FUNCIONAL" | "COMPORTAMENTAL" }[] = []
  for (const tipo of cubiertos) {
    const propias = competencias.filter((c) => c.aplicaA.includes(tipo))
    if (!propias.some((c) => c.tipo === "FUNCIONAL")) faltan.push({ tipo, falta: "FUNCIONAL" })
    if (!propias.some((c) => c.tipo === "COMPORTAMENTAL")) faltan.push({ tipo, falta: "COMPORTAMENTAL" })
  }
  return faltan
}

/** Mensajes para el usuario de los tipos incompletos, con las etiquetas de las listas. */
export function mensajesProtocolo(competencias: Competencia[], etiquetaTipo: (t: TipoEvaluado) => string): string[] {
  const errores: string[] = []
  if (competencias.length === 0) errores.push("Agregue al menos una competencia.")
  if (competencias.length > MAXIMO_COMPETENCIAS) errores.push(`El protocolo admite hasta ${MAXIMO_COMPETENCIAS} competencias.`)
  for (const { tipo, falta } of tiposIncompletos(competencias)) {
    errores.push(`${etiquetaTipo(tipo)}: falta una competencia ${falta === "FUNCIONAL" ? "funcional" : "comportamental"}.`)
  }
  return errores
}
