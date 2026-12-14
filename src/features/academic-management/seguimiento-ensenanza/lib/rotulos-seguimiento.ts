import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { rotuloEnMinuscula } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { deConArticulo } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"

/** Rótulo oficial de la Ejecución (Regla 95) de un Referente: «Actividad» / «Actividades». */
export interface RotuloEjecucion {
  singular: string
  plural: string
}

interface ParRotulo {
  singular: string | null | undefined
  plural: string | null | undefined
}

/** El par que comparten todas las filas; con un NULL o con pares distintos no hay un nombre honesto y devuelve `undefined`. */
export function rotuloComun(filas: readonly ParRotulo[]): RotuloEjecucion | undefined {
  const primera = filas[0]
  if (!primera?.singular || !primera.plural) return undefined
  const { singular, plural } = primera
  const igual = filas.every((f) => f.singular === singular && f.plural === plural)
  return igual ? { singular, plural } : undefined
}

/** Plural en minúscula para mitad de frase; `undefined` si no hay un solo rótulo. */
export function pluralEnMinuscula(rotulo: RotuloEjecucion | undefined): string | undefined {
  return rotulo && rotuloEnMinuscula(rotulo.plural)
}

/** Ayuda de «Resultados registrados»: nombra la ejecución solo si es la misma en toda la página. */
export function ayudaResultados(rotulo: RotuloEjecucion | undefined): string {
  const plural = pluralEnMinuscula(rotulo)
  return plural
    ? `Porcentaje de los resultados esperados de sus ${plural} ya cerradas que ya tienen registro.`
    : "Porcentaje de los resultados esperados que ya tienen registro, sobre lo ya cerrado."
}

/** Desde cuándo corre el plazo de las evaluaciones: «la fecha de cierre de la actividad» o, sin rótulo común, sin nombrarla. */
export function desdeElCierre(rotulo: RotuloEjecucion | undefined): string {
  return rotulo ? `la fecha de cierre ${deConArticulo(rotulo.singular)}` : "la fecha de cierre"
}

/** La agenda solo trae el singular por actividad: un solo rótulo en el rango, y su plural en minúscula; si no, `undefined`. */
export function pluralComunDeAgenda(singulares: readonly (string | null | undefined)[]): string | undefined {
  const distintos = new Set(singulares)
  if (distintos.size !== 1) return undefined
  const [unico] = distintos
  return unico ? rotuloEnMinuscula(pluralizarRotulo(unico)) : undefined
}

/** Fila de barras de la agenda: «Actividades»; sin un rótulo común, «Programación». */
export function etiquetaFilaAgenda(plural: string | undefined): string {
  return plural ? plural.charAt(0).toUpperCase() + plural.slice(1) : "Programación"
}

export function vacioAgenda(plural: string | undefined): string {
  return plural ? `No tiene ${plural} ni clases en estas fechas.` : "No tiene programación ni clases en estas fechas."
}
