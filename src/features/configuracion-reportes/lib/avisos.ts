import type { AvisoCorreo, ContenidoAviso } from "@/features/configuracion-reportes/api/types-plantillas"
import { camposEscritos } from "@/features/configuracion-reportes/lib/plantilla-validacion"

export const ASUNTO_MIN = 5
export const ASUNTO_MAX = 120
export const TEXTO_AVISO_MIN = 20
export const TEXTO_AVISO_MAX = 1000

/** Datos de la evaluación que un aviso nunca lleva (Regla 15; la misma lista de V830.14). */
const RESERVADOS = /(nivel|calificacion|puntaje|puntuacion|nota|valoracion|resultado|competencia|compromiso|evidencia|protocolo)/

const comparable = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

export type ErroresAviso = Partial<Record<keyof ContenidoAviso, string>>

const errorDeCampos = (texto: string, campos: readonly string[]): string | undefined => {
  const ajenos = camposEscritos(texto).filter((c) => !campos.includes(c))
  if (ajenos.some((c) => RESERVADOS.test(comparable(c)))) return "El texto no puede incluir datos de la evaluación."
  return ajenos.length > 0 ? `El campo [${ajenos[0]}] no está disponible en este aviso.` : undefined
}

/** Mismas reglas y mensajes que el back, en el campo del que hablan. */
export function validarAviso({ asunto, texto }: ContenidoAviso, campos: readonly string[]): ErroresAviso {
  const errores: ErroresAviso = {}
  if (asunto.trim().length < ASUNTO_MIN || asunto.length > ASUNTO_MAX) errores.asunto = `El asunto debe tener entre ${ASUNTO_MIN} y ${ASUNTO_MAX} caracteres.`
  else errores.asunto = errorDeCampos(asunto, campos)
  if (texto.trim().length < TEXTO_AVISO_MIN || texto.length > TEXTO_AVISO_MAX) {
    errores.texto = `El texto debe tener entre ${TEXTO_AVISO_MIN} y ${TEXTO_AVISO_MAX} caracteres.`
  } else errores.texto = errorDeCampos(texto, campos)
  return errores
}

export const hayErroresAviso = (errores: ErroresAviso) => Boolean(errores.asunto || errores.texto)

/** El back no dice en qué campo está el error: los del asunto lo nombran; los demás van al texto. */
export const campoDelErrorAviso = (mensaje: string | null): keyof ContenidoAviso | null =>
  mensaje == null ? null : /^El asunto/i.test(mensaje) ? "asunto" : /^El (texto|campo)/i.test(mensaje) ? "texto" : null

export type ColumnaAviso = "nombre" | "destinatario" | "asunto"
const COLUMNAS: readonly string[] = ["nombre", "destinatario", "asunto"] satisfies ColumnaAviso[]

/** Son ocho filas fijas ya cargadas y el back no las ordena por columna: el orden se aplica aquí. Sin columna, el del catálogo. */
export function ordenarAvisos(avisos: readonly AvisoCorreo[], columna: string | undefined, desc: boolean): AvisoCorreo[] {
  if (!columna || !COLUMNAS.includes(columna)) return [...avisos]
  const clave = columna as ColumnaAviso
  return [...avisos].sort((a, b) => a[clave].localeCompare(b[clave], "es") * (desc ? -1 : 1))
}
