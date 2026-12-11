import * as z from "zod"

import { invalidDate, maxLength, range, required } from "@/lib/forms/messages"
import type { Adaptacion, Actividad } from "@/features/planeador/api/types/actividad"
import type {
  AdaptacionCuestionarioBorrador,
  CuestionarioAdaptacion,
  GuardarAdaptacionCuestionarioInput,
} from "@/features/planeador/api/types/cuestionario"
import {
  DURACION_MAX,
  DURACION_MIN,
  INSTRUCCIONES_MAX,
  NOMBRE_INSTRUMENTO_CUESTIONARIO,
  PREGUNTAS_MAX,
  preguntaDesdeConfig,
  preguntaValida,
  preguntasParaGuardar,
  recortarFecha,
  validarPregunta,
} from "@/features/planeador/lib/cuestionario-validaciones"

/** `VALOR` de `ADAPTACION_CUESTIONARIO` (el back compara por este texto). */
export const ADAPTACION_CUESTIONARIO = {
  tiempo: "Tiempo adicional",
  ventana: "Apertura o cierre particulares",
  version: "Versión alternativa de preguntas",
} as const

export const ADAPTACION_CUESTIONARIO_MIN = 1
export const ADAPTACION_CUESTIONARIO_MAX = 3

export type CampoAdaptacionCuestionario =
  | "tipos"
  | "tiempoAdicionalMin"
  | "apertura"
  | "cierre"
  | "instrucciones"
  | "preguntas"

export type ErroresAdaptacionCuestionario = Partial<Record<CampoAdaptacionCuestionario, string>>

export interface VentanaActividad {
  /** `yyyy-MM-dd`, vacío si no hay. */
  inicio: string
  /** `yyyy-MM-dd`, vacío si no hay. */
  fin: string
}

export const adaptacionCuestionarioVacia = (): AdaptacionCuestionarioBorrador => ({
  tipos: [],
  tiempoAdicionalMin: undefined,
  apertura: "",
  cierre: "",
  instrucciones: "",
  preguntas: [],
})

const fechaValida = (valor: string) => !Number.isNaN(Date.parse(valor))

/** «50 min (30 + 20)»; vacío si falta la duración base o el tiempo adicional. */
export function duracionEstudianteTexto(base: number | null | undefined, adicional: number | undefined): string {
  if (base == null || adicional == null || !Number.isFinite(adicional)) return ""
  return `${base + adicional} min (${base} + ${adicional})`
}

const tiempoSchema = z
  .number({ error: required("El tiempo adicional") })
  .int(range(DURACION_MIN, DURACION_MAX, "El tiempo adicional"))
  .min(DURACION_MIN, range(DURACION_MIN, DURACION_MAX, "El tiempo adicional"))
  .max(DURACION_MAX, range(DURACION_MIN, DURACION_MAX, "El tiempo adicional"))

const fechaHoraSchema = (sujeto: string, femenino: boolean) =>
  z.string().min(1, required(sujeto, { femenino })).refine(fechaValida, invalidDate())

const instruccionesSchema = z
  .string()
  .trim()
  .min(1, required("Las instrucciones de la versión", { femenino: true }))
  .max(INSTRUCCIONES_MAX, maxLength(INSTRUCCIONES_MAX, "Las instrucciones"))

function primerMensaje(resultado: z.ZodSafeParseResult<unknown>): string | undefined {
  return resultado.success ? undefined : resultado.error.issues[0]?.message
}

export function validarAdaptacionCuestionario(
  borrador: AdaptacionCuestionarioBorrador,
  ventana: VentanaActividad = { inicio: "", fin: "" },
): ErroresAdaptacionCuestionario {
  const errores: ErroresAdaptacionCuestionario = {}
  const { tipos } = borrador
  if (tipos.length < ADAPTACION_CUESTIONARIO_MIN || tipos.length > ADAPTACION_CUESTIONARIO_MAX) {
    errores.tipos = `Elija de ${ADAPTACION_CUESTIONARIO_MIN} a ${ADAPTACION_CUESTIONARIO_MAX} adaptaciones del cuestionario.`
  }

  if (tipos.includes(ADAPTACION_CUESTIONARIO.tiempo)) {
    const mensaje = primerMensaje(tiempoSchema.safeParse(borrador.tiempoAdicionalMin))
    if (mensaje) errores.tiempoAdicionalMin = mensaje
  }

  if (tipos.includes(ADAPTACION_CUESTIONARIO.ventana)) {
    const apertura = primerMensaje(fechaHoraSchema("La apertura particular", true).safeParse(borrador.apertura))
    const cierre = primerMensaje(fechaHoraSchema("El cierre particular", false).safeParse(borrador.cierre))
    if (apertura) errores.apertura = apertura
    if (cierre) errores.cierre = cierre
    if (!apertura && ventana.inicio && borrador.apertura.slice(0, 10) < ventana.inicio) {
      errores.apertura = "La apertura debe estar dentro de las fechas de la actividad."
    }
    if (!cierre && ventana.fin && borrador.cierre.slice(0, 10) > ventana.fin) {
      errores.cierre = "El cierre debe estar dentro de las fechas de la actividad."
    }
    if (!apertura && !cierre && !errores.cierre && borrador.cierre <= borrador.apertura) {
      errores.cierre = "El cierre debe ser posterior a la apertura."
    }
  }

  if (tipos.includes(ADAPTACION_CUESTIONARIO.version)) {
    const instrucciones = primerMensaje(instruccionesSchema.safeParse(borrador.instrucciones))
    if (instrucciones) errores.instrucciones = instrucciones
    if (borrador.preguntas.length === 0) errores.preguntas = "Agregue al menos una pregunta."
    else if (borrador.preguntas.length > PREGUNTAS_MAX) errores.preguntas = `La versión admite hasta ${PREGUNTAS_MAX} preguntas.`
    else if (borrador.preguntas.some((p) => !preguntaValida(validarPregunta(p)))) {
      errores.preguntas = "Hay preguntas incompletas: edítelas para corregirlas."
    }
  }
  return errores
}

export const adaptacionCuestionarioValida = (
  borrador: AdaptacionCuestionarioBorrador,
  ventana?: VentanaActividad,
): boolean => Object.keys(validarAdaptacionCuestionario(borrador, ventana)).length === 0

export function borradorAdaptacionDesdeConfig(adaptacion: CuestionarioAdaptacion): AdaptacionCuestionarioBorrador {
  return {
    tipos: adaptacion.tipos,
    tiempoAdicionalMin: adaptacion.tiempoAdicionalMin ?? undefined,
    apertura: recortarFecha(adaptacion.apertura),
    cierre: recortarFecha(adaptacion.cierre),
    instrucciones: adaptacion.version?.instrucciones ?? "",
    preguntas: (adaptacion.version?.preguntas ?? []).map(preguntaDesdeConfig),
  }
}

/** Solo viaja lo que el tipo elegido admite: el back rechaza campos de tipos no elegidos. */
export function toGuardarAdaptacionInput(
  actividadId: number,
  pkTactividadEstudiante: number,
  borrador: AdaptacionCuestionarioBorrador,
): GuardarAdaptacionCuestionarioInput {
  const { tipos } = borrador
  const conTiempo = tipos.includes(ADAPTACION_CUESTIONARIO.tiempo)
  const conVentana = tipos.includes(ADAPTACION_CUESTIONARIO.ventana)
  const conVersion = tipos.includes(ADAPTACION_CUESTIONARIO.version)
  return {
    actividadId,
    pkTactividadEstudiante,
    tipos,
    tiempoAdicionalMin: conTiempo ? (borrador.tiempoAdicionalMin ?? null) : null,
    apertura: conVentana ? `${borrador.apertura}:00` : null,
    cierre: conVentana ? `${borrador.cierre}:00` : null,
    instrucciones: conVersion ? borrador.instrucciones : null,
    preguntas: conVersion ? preguntasParaGuardar(borrador.preguntas) : [],
  }
}

const huella = (borrador: AdaptacionCuestionarioBorrador): string => JSON.stringify(toGuardarAdaptacionInput(0, 0, borrador))

const pkDeMatricula = (asignados: Actividad["estudiantesAsignados"], matriculaId: number): number | undefined =>
  asignados?.find((a) => a.matriculaId === matriculaId)?.pkTactividadEstudiante

const guardadasDeFila = (
  adaptacion: Adaptacion,
  asignados: Actividad["estudiantesAsignados"],
  guardadas: CuestionarioAdaptacion[],
): CuestionarioAdaptacion[] =>
  adaptacion.estudiantesIds.flatMap((id) => {
    const guardada = guardadas.find((g) => g.pkTactividadEstudiante === pkDeMatricula(asignados, id))
    return guardada ? [guardada] : []
  })

/** Carga en cada adaptación del Bloque 6 la del cuestionario de su primer estudiante y avisa si los de la fila difieren. */
export function adaptacionesConCuestionario(
  adaptaciones: Adaptacion[],
  asignados: Actividad["estudiantesAsignados"],
  guardadas: CuestionarioAdaptacion[],
): Adaptacion[] {
  return adaptaciones.map((adaptacion) => {
    const deLaFila = guardadasDeFila(adaptacion, asignados, guardadas)
    if (deLaFila.length === 0) return adaptacion
    const huellas = new Set(deLaFila.map((g) => huella(borradorAdaptacionDesdeConfig(g))))
    return {
      ...adaptacion,
      cuestionario: borradorAdaptacionDesdeConfig(deLaFila[0]),
      cuestionarioDivergente: huellas.size > 1 ? true : undefined,
    }
  })
}

/** La adaptación sin lo que no es de `PUT .../adaptaciones` (reemplazo total): lo del cuestionario viaja por sus endpoints. */
export function sinCamposDelCuestionario(adaptacion: Adaptacion): Adaptacion {
  const copia = { ...adaptacion }
  delete copia.cuestionario
  delete copia.cuestionarioDivergente
  return copia
}

/** Con el instrumento Cuestionario en línea la versión modificada es «No»; el valor anterior sigue en el formulario, no en lo que se envía. */
export function adaptacionParaPut(adaptacion: Adaptacion, conCuestionario: boolean): Adaptacion {
  const base = sinCamposDelCuestionario(adaptacion)
  if (!conCuestionario) return base
  return {
    ...base,
    versionModificada: "no",
    versionModificadaRef: "",
    nombrePlantilla: "",
    archivos: [],
    archivoId: undefined,
    archivoNombre: undefined,
  }
}

export const esActividadConCuestionario = (values: Pick<Actividad, "esEvaluativa" | "instrumento">): boolean =>
  values.esEvaluativa && values.instrumento === NOMBRE_INSTRUMENTO_CUESTIONARIO

export interface PlanAdaptacionesCuestionario {
  guardar: GuardarAdaptacionCuestionarioInput[]
  /** `pk_tactividad_estudiante` cuya adaptación el usuario vio en el formulario y quitó. */
  quitar: number[]
  /** Matrículas con adaptación pendiente que aún no son estudiantes de la actividad guardada: hay que guardar de nuevo. */
  sinAplicar: number[]
}

const PLAN_VACIO: PlanAdaptacionesCuestionario = { guardar: [], quitar: [], sinAplicar: [] }

const cuestionarioDe = (adaptacion: Adaptacion | undefined): AdaptacionCuestionarioBorrador =>
  adaptacion?.cuestionario ?? adaptacionCuestionarioVacia()

/**
 * Qué escribir y qué quitar por estudiante. Solo escribe las filas cuya adaptación del cuestionario el usuario tocó
 * (frente a `iniciales`, el formulario recién cargado) y solo quita lo que esas filas mostraban y ya no está.
 */
export function planAdaptacionesCuestionario(
  actividadId: number,
  adaptaciones: Adaptacion[],
  iniciales: Adaptacion[],
  asignados: Actividad["estudiantesAsignados"],
  guardadas: CuestionarioAdaptacion[],
): PlanAdaptacionesCuestionario {
  if (!asignados?.length) return PLAN_VACIO
  const deseadas = new Map<number, AdaptacionCuestionarioBorrador>()
  const cubiertas = new Set<number>()
  const sinAplicar: number[] = []
  for (const adaptacion of adaptaciones) {
    const inicial = adaptacion.pk === undefined ? undefined : iniciales.find((i) => i.pk === adaptacion.pk)
    const conTipos = cuestionarioDe(adaptacion).tipos.length > 0
    const tocada = huella(cuestionarioDe(adaptacion)) !== huella(cuestionarioDe(inicial))
    for (const matriculaId of adaptacion.estudiantesIds) {
      const agregado = inicial != null && !inicial.estudiantesIds.includes(matriculaId)
      const escribir = conTipos && (tocada || (agregado && !adaptacion.cuestionarioDivergente))
      const pk = pkDeMatricula(asignados, matriculaId)
      if (pk == null) {
        if (escribir) sinAplicar.push(matriculaId)
        continue
      }
      if (conTipos) cubiertas.add(pk)
      if (escribir) deseadas.set(pk, cuestionarioDe(adaptacion))
    }
  }
  const previas = new Map(guardadas.map((g) => [g.pkTactividadEstudiante, huella(borradorAdaptacionDesdeConfig(g))]))
  const vistas = new Set(
    iniciales.flatMap((i) => guardadasDeFila(i, asignados, guardadas).map((g) => g.pkTactividadEstudiante)),
  )
  return {
    guardar: [...deseadas]
      .filter(([pk, borrador]) => previas.get(pk) !== huella(borrador))
      .map(([pk, borrador]) => toGuardarAdaptacionInput(actividadId, pk, borrador)),
    quitar: [...vistas].filter((pk) => !cubiertas.has(pk)),
    sinAplicar,
  }
}
