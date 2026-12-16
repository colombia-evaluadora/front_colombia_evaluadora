/**
 * Reglas del cronograma del ciclo (informe, Sección 8.2; guía D.5.CRO.1 a 3). Las usa el formulario para avisar
 * antes de guardar; el back las vuelve a validar al publicar (el mock usa estas mismas).
 */
import type { Etapa, TipoEtapa } from "@/features/evaluacion-desempeno/api/types"

/** Cuántas etapas de cada tipo admite el constructor (Seguimiento hasta 3, Valoración intermedia hasta 2). */
export const MAXIMO_POR_TIPO: Record<TipoEtapa, number> = {
  PLANEACION: 1,
  SEGUIMIENTO: 3,
  VALORACION_INTERMEDIA: 2,
  VALORACION_FINAL: 1,
  NOTIFICACION_RECURSOS: 1,
}

/** Orden de las etapas en la tabla (el del ciclo). */
export const ORDEN_TIPO: TipoEtapa[] = ["PLANEACION", "SEGUIMIENTO", "VALORACION_INTERMEDIA", "VALORACION_FINAL", "NOTIFICACION_RECURSOS"]

export const llevaNombre = (tipo: TipoEtapa) => tipo === "SEGUIMIENTO" || tipo === "VALORACION_INTERMEDIA"
export const esValoracion = (tipo: TipoEtapa) => tipo === "VALORACION_INTERMEDIA" || tipo === "VALORACION_FINAL"

export const NOMBRE_MIN = 3
export const NOMBRE_MAX = 60

/** Notificación y recursos puede cruzarse con la Valoración final; el resto de etapas no se traslapan. */
const puedenCruzarse = (a: TipoEtapa, b: TipoEtapa) =>
  (a === "NOTIFICACION_RECURSOS" && b === "VALORACION_FINAL") || (a === "VALORACION_FINAL" && b === "NOTIFICACION_RECURSOS")

const seCruzan = (a: Etapa, b: Etapa) => a.inicio <= b.fin && b.inicio <= a.fin

const nombreDe = (e: Etapa, etiquetas: Partial<Record<TipoEtapa, string>>) => e.nombre?.trim() || etiquetas[e.tipo] || e.tipo

/** Errores por campo de una etapa frente a las demás del cronograma (formulario Agregar / Modificar etapa). */
export function validarEtapa(
  etapa: Etapa,
  otras: Etapa[],
  etiquetas: Partial<Record<TipoEtapa, string>> = {},
): Partial<Record<"tipo" | "nombre" | "inicio" | "fin" | "peso", string>> {
  const errores: Partial<Record<"tipo" | "nombre" | "inicio" | "fin" | "peso", string>> = {}
  if (otras.filter((o) => o.tipo === etapa.tipo).length >= MAXIMO_POR_TIPO[etapa.tipo]) {
    const max = MAXIMO_POR_TIPO[etapa.tipo]
    errores.tipo = max === 1 ? "Esta etapa ya está en el cronograma." : `Esta etapa admite hasta ${max}.`
  }
  if (llevaNombre(etapa.tipo)) {
    const n = etapa.nombre?.trim() ?? ""
    if (!n) errores.nombre = "El nombre es obligatorio."
    else if (n.length < NOMBRE_MIN || n.length > NOMBRE_MAX) errores.nombre = `De ${NOMBRE_MIN} a ${NOMBRE_MAX} caracteres.`
    else if (otras.some((o) => o.nombre?.trim().toLowerCase() === n.toLowerCase())) errores.nombre = "Ya hay una etapa con ese nombre."
  }
  if (!etapa.inicio) errores.inicio = "La fecha de inicio es obligatoria."
  if (!etapa.fin) errores.fin = "La fecha de fin es obligatoria."
  else if (etapa.inicio && etapa.fin < etapa.inicio) errores.fin = "La fecha de fin no puede ser anterior a la de inicio."
  if (etapa.inicio && etapa.fin && !errores.fin) {
    const cruce = otras.find((o) => seCruzan(etapa, o) && !puedenCruzarse(etapa.tipo, o.tipo))
    if (cruce) errores.inicio = `Las fechas se cruzan con ${nombreDe(cruce, etiquetas)}.`
  }
  if (esValoracion(etapa.tipo)) {
    if (etapa.peso == null || Number.isNaN(etapa.peso)) errores.peso = "El peso es obligatorio en las valoraciones."
    else if (etapa.peso < 1 || etapa.peso > 100) errores.peso = "Entre 1 y 100."
  }
  return errores
}

/** Suma de los pesos de las valoraciones. */
export const sumaPesos = (etapas: Etapa[]) => etapas.filter((e) => esValoracion(e.tipo)).reduce((a, e) => a + (e.peso ?? 0), 0)

/**
 * Lo que impide publicar (D.5.CRO.3): sin Valoración final, pesos que no suman 100 o etapas que se traslapan. Vacío
 * si se puede publicar.
 */
export function erroresPublicacion(etapas: Etapa[], etiquetas: Partial<Record<TipoEtapa, string>> = {}): string[] {
  const errores: string[] = []
  if (!etapas.some((e) => e.tipo === "VALORACION_FINAL")) errores.push("Falta la etapa Valoración final.")
  if (!etapas.some((e) => e.tipo === "NOTIFICACION_RECURSOS")) errores.push("Falta la etapa Notificación y recursos.")
  if (etapas.length < 2 || etapas.length > 8) errores.push("El cronograma lleva de 2 a 8 etapas.")
  const suma = sumaPesos(etapas)
  if (suma !== 100) errores.push(`Los pesos de las valoraciones deben sumar 100 (ahora suman ${suma}).`)
  for (let i = 0; i < etapas.length; i++) {
    for (let j = i + 1; j < etapas.length; j++) {
      const a = etapas[i]
      const b = etapas[j]
      if (seCruzan(a, b) && !puedenCruzarse(a.tipo, b.tipo)) {
        errores.push(`Las etapas ${nombreDe(a, etiquetas)} y ${nombreDe(b, etiquetas)} se traslapan.`)
      }
    }
  }
  return errores
}

/** Etapas en el orden del ciclo: por tipo y, dentro del tipo, por fecha de inicio. */
export const ordenarEtapas = (etapas: Etapa[]) =>
  [...etapas].sort((a, b) => ORDEN_TIPO.indexOf(a.tipo) - ORDEN_TIPO.indexOf(b.tipo) || a.inicio.localeCompare(b.inicio))
