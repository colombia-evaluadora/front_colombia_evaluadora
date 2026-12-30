import * as z from "zod"

import { invalidDate, maxLength, range, required } from "@/lib/forms/messages"
import type {
  CuestionarioBorrador,
  CuestionarioBorradorPregunta,
  CuestionarioConfig,
  CuestionarioPregunta,
  GuardarCuestionarioInput,
} from "@/features/planeador/api/types/cuestionario"

export const TITULO_MAX = 120
export const INSTRUCCIONES_MAX = 5000
export const DURACION_MIN = 1
export const DURACION_MAX = 600
export const INTENTOS_MIN = 1
export const INTENTOS_MAX = 10
export const PREGUNTAS_MAX = 200
export const ENUNCIADO_MAX = 5000
export const OPCION_MAX = 500
export const OPCIONES_MIN = 2
export const OPCIONES_MAX = 10
export const PUNTAJE_MAX = 9999.9

/** `VALOR` de `TIPO_PREGUNTA` (el back compara por este texto). */
export const TIPO_PREGUNTA = {
  unica: "Selección única",
  verdaderoFalso: "Verdadero o falso",
  multiple: "Selección múltiple",
  abierta: "Respuesta abierta",
  archivo: "Archivo",
} as const

export const OPCIONES_VERDADERO_FALSO = ["Verdadero", "Falso"] as const

export const tipoLlevaOpciones = (tipo: string): boolean =>
  tipo === TIPO_PREGUNTA.unica || tipo === TIPO_PREGUNTA.verdaderoFalso || tipo === TIPO_PREGUNTA.multiple

export const tipoUnaCorrecta = (tipo: string): boolean =>
  tipo === TIPO_PREGUNTA.unica || tipo === TIPO_PREGUNTA.verdaderoFalso

export type CampoConfiguracion =
  | "titulo"
  | "instrucciones"
  | "apertura"
  | "cierre"
  | "duracionMin"
  | "intentosPermitidos"
  | "orden"
  | "retroalimentacion"

export type CampoPregunta = "tipo" | "enunciado" | "puntajeMax" | "opciones"

const fechaValida = (valor: string) => !Number.isNaN(Date.parse(valor))

const enteroEnRango = (min: number, max: number, sujeto: string) =>
  z
    .number({ error: required(sujeto, { femenino: true }) })
    .int(range(min, max, sujeto))
    .min(min, range(min, max, sujeto))
    .max(max, range(min, max, sujeto))

const configuracionSchema = z
  .object({
    titulo: z.string().trim().min(1, required("El título")).max(TITULO_MAX, maxLength(TITULO_MAX, "El título")),
    instrucciones: z
      .string()
      .trim()
      .min(1, required("Las instrucciones", { femenino: true }))
      .max(INSTRUCCIONES_MAX, maxLength(INSTRUCCIONES_MAX, "Las instrucciones")),
    apertura: z.string().min(1, required("La apertura", { femenino: true })).refine(fechaValida, invalidDate()),
    cierre: z.string().min(1, required("El cierre")).refine(fechaValida, invalidDate()),
    duracionMin: enteroEnRango(DURACION_MIN, DURACION_MAX, "La duración"),
    intentosPermitidos: enteroEnRango(INTENTOS_MIN, INTENTOS_MAX, "Los intentos"),
    orden: z.string(),
    retroalimentacion: z.string(),
  })
  .superRefine((valor, ctx) => {
    if (valor.apertura && valor.cierre && fechaValida(valor.apertura) && fechaValida(valor.cierre) && valor.cierre <= valor.apertura) {
      ctx.addIssue({ code: "custom", path: ["cierre"], message: "El cierre debe ser posterior a la apertura." })
    }
  })

export type ErroresConfiguracion = Partial<Record<CampoConfiguracion, string>>

export function validarConfiguracion(borrador: CuestionarioBorrador): ErroresConfiguracion {
  const resultado = configuracionSchema.safeParse(borrador)
  if (resultado.success) return {}
  const errores: ErroresConfiguracion = {}
  for (const issue of resultado.error.issues) {
    const campo = issue.path[0] as CampoConfiguracion
    errores[campo] ??= issue.message
  }
  return errores
}

export interface ErroresPregunta {
  tipo?: string
  enunciado?: string
  puntajeMax?: string
  opciones?: string
  /** Por id de opción. */
  opcion: Record<number, string>
}

export function puntajeUnDecimal(valor: number): boolean {
  return Math.abs(Math.round(valor * 10) - valor * 10) < 1e-9
}

/** Puntaje de una pregunta en la versión alternativa: mayor que 0 y con un solo decimal. */
export function validarPuntajeVersion(texto: string): string | null {
  const valor = parsePuntaje(texto)
  if (valor == null || valor <= 0) return "Debe ser mayor que 0"
  return puntajeUnDecimal(valor) ? null : "Use un solo decimal"
}

export function validarPregunta(pregunta: CuestionarioBorradorPregunta): ErroresPregunta {
  const errores: ErroresPregunta = { opcion: {} }
  if (!pregunta.tipo) errores.tipo = "Elija el tipo de pregunta."
  const enunciado = pregunta.enunciado.trim()
  if (!enunciado) errores.enunciado = required("El enunciado")
  else if (enunciado.length > ENUNCIADO_MAX) errores.enunciado = maxLength(ENUNCIADO_MAX, "El enunciado")

  const puntaje = pregunta.puntajeMax
  if (puntaje == null || Number.isNaN(puntaje)) errores.puntajeMax = required("El puntaje máximo")
  else if (puntaje <= 0) errores.puntajeMax = "El puntaje máximo debe ser mayor que cero."
  else if (!puntajeUnDecimal(puntaje)) errores.puntajeMax = "El puntaje máximo admite un solo decimal."
  else if (puntaje > PUNTAJE_MAX) errores.puntajeMax = "El puntaje máximo no puede pasar de 9999,9."

  if (!tipoLlevaOpciones(pregunta.tipo)) return errores

  const { opciones } = pregunta
  const correctas = opciones.filter((o) => o.esCorrecta).length
  if (pregunta.tipo === TIPO_PREGUNTA.verdaderoFalso && opciones.length !== 2) {
    errores.opciones = "Verdadero o falso lleva exactamente 2 opciones."
  } else if (opciones.length < OPCIONES_MIN || opciones.length > OPCIONES_MAX) {
    errores.opciones = `Agregue de ${OPCIONES_MIN} a ${OPCIONES_MAX} opciones.`
  } else if (correctas === 0) {
    errores.opciones =
      pregunta.tipo === TIPO_PREGUNTA.multiple ? "Marque al menos una opción correcta." : "Marque la opción correcta."
  } else if (tipoUnaCorrecta(pregunta.tipo) && correctas !== 1) {
    errores.opciones = "Marque exactamente una opción correcta."
  }
  for (const opcion of opciones) {
    const texto = opcion.texto.trim()
    if (!texto) errores.opcion[opcion.id] = required("La opción", { femenino: true })
    else if (texto.length > OPCION_MAX) errores.opcion[opcion.id] = maxLength(OPCION_MAX, "La opción")
  }
  return errores
}

export function preguntaValida(errores: ErroresPregunta): boolean {
  return !errores.tipo && !errores.enunciado && !errores.puntajeMax && !errores.opciones && Object.keys(errores.opcion).length === 0
}

export function totalPuntaje(preguntas: Pick<CuestionarioBorradorPregunta, "puntajeMax">[]): number {
  const suma = preguntas.reduce((acc, p) => acc + (p.puntajeMax != null && Number.isFinite(p.puntajeMax) ? p.puntajeMax : 0), 0)
  return Math.round(suma * 10) / 10
}

/** Puntaje escrito con coma o punto → número, o `undefined` si está vacío o no es número. */
export function parsePuntaje(texto: string): number | undefined {
  const limpio = texto.trim().replace(",", ".")
  if (!limpio) return undefined
  const valor = Number(limpio)
  return Number.isFinite(valor) ? valor : undefined
}

const FECHA_HORA = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/

/** `yyyy-MM-ddTHH:mm` → `dd/MM/yyyy HH:mm`; sin fecha, vacío. */
export function formatoFechaHora(valor: string | null | undefined): string {
  const partes = FECHA_HORA.exec(valor ?? "")
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]} ${partes[4]}:${partes[5]}` : ""
}

/** `yyyy-MM-ddTHH:mm` → `dd/MM HH:mm` (el badge «Disponible desde 20/05 08:00»). */
export function formatoFechaHoraCorto(valor: string | null | undefined): string {
  const partes = FECHA_HORA.exec(valor ?? "")
  return partes ? `${partes[3]}/${partes[2]} ${partes[4]}:${partes[5]}` : ""
}

export const NOMBRE_INSTRUMENTO_CUESTIONARIO = "Cuestionario en línea"

/** A.2.CUE.1: se avisa antes de que ocurra, porque después ya no se puede corregir (Regla 39). */
export const MENSAJE_CUESTIONARIO_PRIMER_INTENTO =
  "Con el primer intento real de un estudiante, todo el Planeador queda en solo lectura, aunque no haya resultado publicado."

export const MENSAJE_CUESTIONARIO_CON_INTENTOS =
  "Un estudiante ya inició un intento: la disponibilidad ya no se puede retirar y el Planeador queda en solo lectura (Regla 39)."

/** Faltantes del cuestionario como lista de avisos (misma forma que los otros instrumentos). */
export function faltantesCuestionario(borrador: CuestionarioBorrador | undefined): string[] {
  if (!borrador) return ["Configure el cuestionario en línea."]
  const faltantes = Object.values(validarConfiguracion(borrador))
  if (borrador.preguntas.length === 0) faltantes.push("Agregue al menos una pregunta.")
  else if (borrador.preguntas.length > PREGUNTAS_MAX) faltantes.push(`El cuestionario admite hasta ${PREGUNTAS_MAX} preguntas.`)
  borrador.preguntas.forEach((pregunta, indice) => {
    if (!preguntaValida(validarPregunta(pregunta))) faltantes.push(`Revise la pregunta ${indice + 1}.`)
  })
  return faltantes
}

/** El borrador sin los ids locales, para saber si cambió respecto de lo guardado. */
export const huellaBorrador = (borrador: CuestionarioBorrador): string =>
  JSON.stringify(borrador, (clave, valor) => (clave === "id" ? undefined : valor))

let siguienteId = 0
export function nuevoIdLocal(): number {
  siguienteId += 1
  return siguienteId
}

export function borradorVacio(
  predeterminados: { orden?: string; retroalimentacion?: string } = {},
): CuestionarioBorrador {
  return {
    titulo: "",
    instrucciones: "",
    apertura: "",
    cierre: "",
    duracionMin: undefined,
    intentosPermitidos: undefined,
    orden: predeterminados.orden ?? "",
    retroalimentacion: predeterminados.retroalimentacion ?? "",
    preguntas: [],
  }
}

/** El back manda `yyyy-MM-ddTHH:mm:ss`; el DatePicker maneja `yyyy-MM-ddTHH:mm`. */
export const recortarFecha = (valor: string | null | undefined): string => (valor ?? "").slice(0, 16)

export function preguntaDesdeConfig(pregunta: CuestionarioPregunta): CuestionarioBorradorPregunta {
  return {
    id: nuevoIdLocal(),
    tipo: pregunta.tipo,
    enunciado: pregunta.enunciado,
    puntajeMax: pregunta.puntajeMax,
    opciones: pregunta.opciones.map((o) => ({ id: nuevoIdLocal(), texto: o.texto, esCorrecta: o.esCorrecta })),
  }
}

export function borradorDesdeConfig(config: CuestionarioConfig): CuestionarioBorrador {
  return {
    titulo: config.titulo,
    instrucciones: config.instrucciones,
    apertura: recortarFecha(config.apertura),
    cierre: recortarFecha(config.cierre),
    duracionMin: config.duracionMin ?? undefined,
    intentosPermitidos: config.intentosPermitidos,
    orden: config.orden,
    retroalimentacion: config.retroalimentacion,
    preguntas: config.preguntas.map(preguntaDesdeConfig),
  }
}

export function preguntasParaGuardar(preguntas: CuestionarioBorradorPregunta[]): CuestionarioPregunta[] {
  return preguntas.map((p) => ({
    tipo: p.tipo,
    enunciado: p.enunciado,
    puntajeMax: p.puntajeMax ?? 0,
    opciones: tipoLlevaOpciones(p.tipo) ? p.opciones.map((o) => ({ texto: o.texto, esCorrecta: o.esCorrecta })) : [],
  }))
}

export function toGuardarInput(
  actividadId: number,
  borrador: CuestionarioBorrador,
  predeterminados: { orden?: string; retroalimentacion?: string } = {},
): GuardarCuestionarioInput {
  return {
    actividadId,
    titulo: borrador.titulo,
    instrucciones: borrador.instrucciones,
    apertura: `${borrador.apertura}:00`,
    cierre: `${borrador.cierre}:00`,
    duracionMin: borrador.duracionMin ?? null,
    intentosPermitidos: borrador.intentosPermitidos ?? 1,
    orden: borrador.orden || (predeterminados.orden ?? ""),
    retroalimentacion: borrador.retroalimentacion || (predeterminados.retroalimentacion ?? ""),
    preguntas: preguntasParaGuardar(borrador.preguntas),
  }
}

/** «Sin intentos iniciados», «1 intento iniciado», «3 intentos iniciados». */
export function textoIntentosIniciados(n: number): string {
  if (n <= 0) return "Sin intentos iniciados"
  return n === 1 ? "1 intento iniciado" : `${n} intentos iniciados`
}
