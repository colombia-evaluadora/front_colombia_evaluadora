import type {
  CuestionarioEstadoPublicacion,
  CuestionarioEstadoRevision,
  IntentoPregunta,
  ResultadoPublicacion,
  RevisionCuestionario,
} from "@/features/planeador/api/types/cuestionario"
import { parsePuntaje, puntajeUnDecimal } from "@/features/planeador/lib/cuestionario-validaciones"

export const ETIQUETA_REVISION: Record<CuestionarioEstadoRevision, string> = {
  SIN_INTENTOS: "Sin intentos",
  PENDIENTE_REVISION: "Pendiente de revisión",
  CALIFICADO: "Calificado",
}

export const COLOR_REVISION = {
  SIN_INTENTOS: "neutral",
  PENDIENTE_REVISION: "warning",
  CALIFICADO: "success",
} as const satisfies Record<CuestionarioEstadoRevision, string>

export const ETIQUETA_PUBLICACION: Record<CuestionarioEstadoPublicacion, string> = {
  SIN_PUBLICAR: "Sin publicar",
  PENDIENTE_APROBACION: "Pendiente de aprobación",
  PUBLICADO: "Publicado",
  RECHAZADO: "Rechazado",
}

export const COLOR_PUBLICACION = {
  SIN_PUBLICAR: "neutral",
  PENDIENTE_APROBACION: "warning",
  PUBLICADO: "success",
  RECHAZADO: "destructive",
} as const satisfies Record<CuestionarioEstadoPublicacion, string>

export const MOTIVO_SIN_INTENTOS = "Sin intentos"
export const MOTIVO_SIN_INTENTO_POR_REVISAR = "No hay un intento para revisar"
export const MOTIVO_NO_PUEDE_PUBLICAR = "Ya está publicado o tiene una revisión pendiente."
export const MOTIVO_NO_PUEDE_VALORAR = "Ya está publicado o pendiente de aprobación."
export const MENSAJE_SIN_LISTOS = "No hay resultados listos para publicar."

export const RESULTADO_MIN = 0
export const RESULTADO_MAX = 100
export const MOTIVO_ALTERNATIVA_MAX = 500
export const COMENTARIO_MAX = 500

const decimal = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** `2,0`; sin valor, `—`. */
export function formatoDecimal(valor: number | null | undefined): string {
  return valor == null || !Number.isFinite(valor) ? "—" : decimal.format(valor)
}

/** `83 %`; sin valor, `—`. */
export function formatoPorcentaje(valor: number | null | undefined): string {
  return valor == null || !Number.isFinite(valor) ? "—" : `${Math.round(valor)} %`
}

/** Regla 57: reenviar una corrección rechazada, o corregir con el período cerrado, exige motivo. */
export function requiereMotivoPublicacion(
  filas: Pick<RevisionCuestionario, "esAlternativa" | "estadoPublicacion" | "porcentajeVigente">[],
  periodoCerrado: boolean,
): boolean {
  return filas.some(
    (f) => !f.esAlternativa && (f.estadoPublicacion === "RECHAZADO" || (periodoCerrado && f.porcentajeVigente != null)),
  )
}

/** Los intentos no usados dejan de estar disponibles al publicar (Regla 110). */
export function oportunidadesQueSeCierran(fila: Pick<RevisionCuestionario, "intentosPermitidos" | "intentosUsados">): number {
  return Math.max(0, fila.intentosPermitidos - fila.intentosUsados)
}

/** El intento que abre «Revisar»: el pendiente de revisión, si no el seleccionado y si no el último. */
export function pkIntentoARevisar(fila: Pick<RevisionCuestionario, "intentos" | "pkIntentoSeleccionado">): number | null {
  const pendiente = fila.intentos.find((i) => i.estadoRevision === "PENDIENTE_REVISION")
  return pendiente?.pk ?? fila.pkIntentoSeleccionado ?? fila.intentos.at(-1)?.pk ?? null
}

/** `83 % · 8,5` (o con la valoración si el formato no es numérico); sin porcentaje, `—`. */
export function textoResultado(porcentaje: number | null, notaHomologada: number | null, valoracion: string | null): string {
  if (porcentaje == null || !Number.isFinite(porcentaje)) return "—"
  const base = formatoPorcentaje(porcentaje)
  if (notaHomologada != null) return `${base} · ${formatoDecimal(notaHomologada)}`
  return valoracion ? `${base} · ${valoracion}` : base
}

export function filasListas(filas: RevisionCuestionario[]): RevisionCuestionario[] {
  return filas.filter((f) => f.puedePublicar)
}

/** Pide páginas hasta reunir `totalCount` filas; una página vacía corta el recorrido aunque el servidor recorte el tamaño. */
export async function recorrerPaginas<T>(
  pedir: (page: number) => Promise<{ rows: T[]; totalCount: number }>,
  maxPaginas = 100,
): Promise<T[]> {
  const todas: T[] = []
  for (let page = 1; page <= maxPaginas; page++) {
    const { rows, totalCount } = await pedir(page)
    if (rows.length === 0) break
    todas.push(...rows)
    if (todas.length >= totalCount) break
  }
  return todas
}

export function esAbierta(pregunta: Pick<IntentoPregunta, "esManual">): boolean {
  return pregunta.esManual
}

/** Un decimal, entre 0 y el máximo de la pregunta; vacío o fuera de rango devuelve el motivo. */
export function validarPuntosManual(texto: string, maximo: number): string | null {
  const valor = parsePuntaje(texto)
  if (valor == null) return "Escriba el puntaje."
  if (valor < 0 || valor > maximo) return `Entre 0 y ${formatoDecimal(maximo)}.`
  if (!puntajeUnDecimal(valor)) return "Un solo decimal."
  return null
}

/** El puntaje escrito difiere del que tenía la pregunta (en una valoración automática, eso es una corrección). */
export function puntajeCorregido(texto: string, original: number | null): boolean {
  const valor = parsePuntaje(texto)
  return valor == null ? texto.trim() !== "" || original != null : valor !== original
}

export const MENSAJE_CORRECCION_SIN_MOTIVO = "Corregir una valoración automática exige un motivo"

/** Corregir una valoración automática exige el motivo en el comentario. */
export function validarMotivoCorreccion(hayCorreccion: boolean, comentario: string): string | null {
  return hayCorreccion && !comentario.trim() ? MENSAJE_CORRECCION_SIN_MOTIVO : null
}

export const EVIDENCIA_ARCHIVOS_MAX = 3
export const EVIDENCIA_ENLACE_MAX = 500
export const MENSAJE_EVIDENCIA_REQUERIDA = "Adjunte la evidencia: de uno a tres archivos o un enlace"

/** Evidencia de una valoración alternativa: de 1 a 3 archivos o un enlace http(s) de hasta 500 caracteres. */
export function validarEvidenciaAlternativa(archivos: number, enlace: string): string | null {
  const texto = enlace.trim()
  if (archivos === 0 && !texto) return MENSAJE_EVIDENCIA_REQUERIDA
  if (archivos > EVIDENCIA_ARCHIVOS_MAX) return MENSAJE_EVIDENCIA_REQUERIDA
  if (!texto) return null
  if (texto.length > EVIDENCIA_ENLACE_MAX) return `Máximo ${EVIDENCIA_ENLACE_MAX} caracteres.`
  try {
    const { protocol } = new URL(texto)
    return protocol === "http:" || protocol === "https:" ? null : "Escriba un enlace que empiece por http:// o https://"
  } catch {
    return "Escriba un enlace que empiece por http:// o https://"
  }
}

/** Resultado de una valoración alternativa: un decimal, entre 0 y 100. */
export function validarResultadoAlternativa(texto: string): string | null {
  const valor = parsePuntaje(texto)
  if (valor == null) return "Escriba el resultado."
  if (valor < RESULTADO_MIN || valor > RESULTADO_MAX) return `Entre ${RESULTADO_MIN} y ${RESULTADO_MAX}.`
  if (!puntajeUnDecimal(valor)) return "Un solo decimal."
  return null
}

export interface BalancePublicacion {
  publicados: number
  pendientes: number
}

export function balancePublicacion(resultados: ResultadoPublicacion[]): BalancePublicacion {
  const pendientes = resultados.filter((r) => r.estado === "PENDIENTE_APROBACION").length
  return { publicados: resultados.length - pendientes, pendientes }
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/** Lo que el backend devolvió, en una frase para el aviso. */
export function mensajePublicacion({ publicados, pendientes }: BalancePublicacion): string {
  const partes = [
    publicados > 0 ? plural(publicados, "resultado publicado", "resultados publicados") : "",
    pendientes > 0 ? plural(pendientes, "resultado enviado a aprobación", "resultados enviados a aprobación") : "",
  ].filter(Boolean)
  return partes.length > 0 ? `${partes.join(" y ")}.` : "No se publicó ningún resultado."
}

export function avisoSolicitudes(cantidad: number): string {
  const verbo = cantidad === 1 ? "se enviará" : "se enviarán"
  return `El período está No calificable: ${verbo} ${plural(cantidad, "solicitud", "solicitudes")} de aprobación. Hasta que se aprueben, sigue vigente el resultado anterior.`
}
