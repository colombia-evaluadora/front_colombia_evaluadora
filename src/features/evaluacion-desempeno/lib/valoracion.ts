import type { EstadoAccionPlan, NivelDesempeno, TipoCompetencia } from "@/features/evaluacion-desempeno/api/types"

/**
 * Reglas puras de la valoración y del plan de desarrollo (D.2.FIC.5 a 8, 15, 17 a 19; informe, Regla 5), compartidas
 * con el mock. El back calcula y lo que vale es lo que devuelve (contrato §4.6); el front usa estas mismas reglas para
 * la vista previa mientras el evaluador escribe.
 *
 * - Promedio funcional y comportamental: ponderados con el peso relativo de cada competencia DENTRO de su tipo.
 * - Calificación de cada valoración: 70 % el promedio funcional y 30 % el comportamental, con decimales.
 * - Calificación final: las calificaciones de las valoraciones del ciclo ponderadas con los pesos del cronograma, y
 *   redondeada a entero SOLO al final (D.2.DOC.1: «78,00» y «82,00» → 80).
 * - Nivel de desempeño: Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59 (D.2.DOC.1); la
 *   misma escala sirve para cada competencia.
 */

// --- Límites de los formularios (contrato §4.6 a §4.9) ------------------------------------------------------

export const PUNTAJE_MIN = 1
export const PUNTAJE_MAX = 100
export const SUSTENTO_MIN = 20
export const SUSTENTO_MAX = 1000
export const OBSERVACIONES_GENERALES_MAX = 2000
export const LUGAR_MIN = 3
export const LUGAR_MAX = 100
export const ACCION_MIN = 10
export const ACCION_MAX = 500
export const RESPONSABLE_MIN = 3
export const RESPONSABLE_MAX = 100
export const AVANCE_MIN = 10
export const AVANCE_MAX = 1000
export const OBSERVACIONES_ACCION_MIN = 10
export const OBSERVACIONES_ACCION_MAX = 500
export const MAX_MB_PROTOCOLO_FIRMADO = 10

/** Peso de cada tipo de competencia en la calificación de una valoración (Regla 5). */
export const PESO_TIPO: Record<TipoCompetencia, number> = { FUNCIONAL: 0.7, COMPORTAMENTAL: 0.3 }

/** Escala del nivel de desempeño (D.2.DOC.1), de mayor a menor. */
export const ESCALA_NIVEL: { nivel: NivelDesempeno; desde: number; hasta: number }[] = [
  { nivel: "SOBRESALIENTE", desde: 90, hasta: 100 },
  { nivel: "SATISFACTORIO", desde: 60, hasta: 89 },
  { nivel: "NO_SATISFACTORIO", desde: 1, hasta: 59 },
]

// --- Cálculo -------------------------------------------------------------------------------------------------

/**
 * Redondeo «hacia arriba en el medio» con `decimales` cifras. Pasa primero por `toFixed(9)` para que el error de coma
 * flotante no tuerza el resultado (0,7 · 85 + 0,3 · 75 da 81,99999… en binario y debe ser 82).
 */
export function redondear(valor: number, decimales = 0): number {
  const factor = 10 ** decimales
  return Math.round(Number((valor * factor).toFixed(9))) / factor
}

export interface CompetenciaCalculo {
  tipo: TipoCompetencia
  /** Peso relativo de la competencia en el protocolo (1, 2…). */
  peso: number
  /** null o NaN mientras no se escriba. */
  puntaje: number | null
}

const conPuntaje = (c: CompetenciaCalculo) => c.puntaje != null && !Number.isNaN(c.puntaje)

/** Promedio de un tipo, ponderado con el peso relativo de cada competencia. null si no hay ningún puntaje del tipo. */
export function promedioTipo(competencias: CompetenciaCalculo[], tipo: TipoCompetencia): number | null {
  const propias = competencias.filter((c) => c.tipo === tipo && conPuntaje(c))
  const pesos = propias.reduce((s, c) => s + (c.peso || 1), 0)
  if (!propias.length || !pesos) return null
  return propias.reduce((s, c) => s + (c.peso || 1) * (c.puntaje as number), 0) / pesos
}

export interface CalculoValoracion {
  /** Con dos decimales (lo que muestra la ficha: «85,00»). */
  promedioFuncional: number | null
  promedioComportamental: number | null
  /** Con dos decimales; null mientras falte el puntaje de alguna competencia (no se muestra una cifra a medias). */
  calificacion: number | null
  /** Todas las competencias tienen puntaje: la calificación ya es la de registrar. */
  completa: boolean
}

/**
 * Promedios y calificación de UNA valoración. Los promedios se ven mientras se escribe, con lo que haya; la calificación,
 * solo con todas las competencias puntuadas. Sale de los promedios sin redondear (el redondeo a dos decimales es solo
 * para guardar y mostrar).
 */
export function calcularValoracion(competencias: CompetenciaCalculo[]): CalculoValoracion {
  const funcional = promedioTipo(competencias, "FUNCIONAL")
  const comportamental = promedioTipo(competencias, "COMPORTAMENTAL")
  const completa = competencias.length > 0 && competencias.every(conPuntaje)
  const calificacion =
    !completa || funcional == null || comportamental == null ? null : PESO_TIPO.FUNCIONAL * funcional + PESO_TIPO.COMPORTAMENTAL * comportamental
  return {
    promedioFuncional: funcional == null ? null : redondear(funcional, 2),
    promedioComportamental: comportamental == null ? null : redondear(comportamental, 2),
    calificacion: calificacion == null ? null : redondear(calificacion, 2),
    completa,
  }
}

/**
 * Calificación final del ciclo: las calificaciones de cada valoración (con sus decimales) ponderadas con los pesos del
 * cronograma, redondeada a entero solo aquí. null mientras alguna valoración no tenga calificación.
 */
export function calificacionFinal(valoraciones: { peso: number; calificacion: number | null }[]): number | null {
  if (!valoraciones.length || valoraciones.some((v) => v.calificacion == null)) return null
  const pesos = valoraciones.reduce((s, v) => s + v.peso, 0)
  if (!pesos) return null
  return redondear(valoraciones.reduce((s, v) => s + v.peso * (v.calificacion as number), 0) / pesos)
}

/** Nivel de desempeño de una calificación o de un puntaje (la misma escala). Con decimales cuenta el valor entero redondeado. */
export function nivelDe(valor: number | null | undefined): NivelDesempeno | null {
  if (valor == null || Number.isNaN(valor)) return null
  const entero = redondear(valor)
  return ESCALA_NIVEL.find((e) => entero >= e.desde && entero <= e.hasta)?.nivel ?? null
}

/**
 * Segunda valoración No satisfactoria consecutiva (D.2.FIC.15): el sistema solo avisa; el plan de desarrollo es
 * obligatorio y el seguimiento del plan del año anterior queda en la ficha.
 */
export const esSegundaNoSatisfactoria = (actual: NivelDesempeno | null, anterior: NivelDesempeno | string | null | undefined) =>
  actual === "NO_SATISFACTORIO" && anterior === "NO_SATISFACTORIO"

// --- Validación de una valoración (registrar) ----------------------------------------------------------------

/** Puntaje válido: entero de 1 a 100. */
export const puntajeValido = (p: number | null | undefined) => p != null && Number.isInteger(p) && p >= PUNTAJE_MIN && p <= PUNTAJE_MAX

/** Sustento válido para registrar: de 20 a 1000 caracteres sin contar los espacios de los extremos. */
export const sustentoValido = (s: string | null | undefined) => {
  const largo = (s ?? "").trim().length
  return largo >= SUSTENTO_MIN && largo <= SUSTENTO_MAX
}

/** Competencias que impiden registrar la valoración (sin puntaje o sin sustento válidos), por nombre. */
export function competenciasIncompletas(competencias: { nombre: string; puntaje: number | null; sustento: string | null }[]): string[] {
  return competencias.filter((c) => !puntajeValido(c.puntaje) || !sustentoValido(c.sustento)).map((c) => c.nombre)
}

// --- Plan de desarrollo --------------------------------------------------------------------------------------

const FINALES: EstadoAccionPlan[] = ["CUMPLIDA", "NO_CUMPLIDA"]

/** El plan se cierra solo si tiene acciones y toda acción está Cumplida o No cumplida (D.2.FIC.8a y 19). */
export const puedeCerrarPlan = (acciones: { estado: EstadoAccionPlan }[]) => acciones.length > 0 && acciones.every((a) => FINALES.includes(a.estado))

/**
 * Estado del plan (`ED_ESTADO_PLAN`): Concertado cuando el evaluado aceptó todas las acciones, En concertación
 * mientras falte alguna, Cerrado al cerrarlo. Sin acciones no hay plan (null).
 */
export function estadoPlan(acciones: { concertacion: string }[], cerrado: boolean): "EN_CONCERTACION" | "CONCERTADO" | "CERRADO" | null {
  if (cerrado) return "CERRADO"
  if (!acciones.length) return null
  return acciones.every((a) => a.concertacion === "CONCERTADO") ? "CONCERTADO" : "EN_CONCERTACION"
}

/** «3 acciones: 2 cumplidas y 1 no cumplida» (D.2.FIC.19). */
export function resumenCierrePlan(acciones: { estado: EstadoAccionPlan }[]): { total: string; detalle: string } {
  const n = acciones.length
  const cumplidas = acciones.filter((a) => a.estado === "CUMPLIDA").length
  const noCumplidas = acciones.filter((a) => a.estado === "NO_CUMPLIDA").length
  const parte = (k: number, uno: string, varios: string) => `${k} ${k === 1 ? uno : varios}`
  const partes = [...(cumplidas ? [parte(cumplidas, "cumplida", "cumplidas")] : []), ...(noCumplidas ? [parte(noCumplidas, "no cumplida", "no cumplidas")] : [])]
  return { total: parte(n, "acción", "acciones"), detalle: partes.join(" y ") }
}
