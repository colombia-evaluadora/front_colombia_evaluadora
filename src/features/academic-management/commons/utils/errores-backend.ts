import { plainTextInvalidChars } from "@/lib/text-input"

/** Errores de un formulario indexados por id de control del DOM. */
export type ErroresPorCampo = Record<string, string>

function mensajeCaracteres(campo: string, invalidos: string[], puntuacion: boolean): string {
  const lista = invalidos.map((c) => (c.trim() ? `"${c}"` : "salto o tabulación")).join(" ")
  const extra = puntuacion ? ", además de . , : ; ¿ ? ¡ ! ( )" : ""
  return `${campo} solo admite letras (con tilde, diéresis o ñ), números, espacios, guiones y apóstrofos${extra}. Quita: ${lista}`
}

/**
 * Valida un texto: vacío (si es obligatorio), largo mínimo/máximo y caracteres
 * permitidos. `puntuacion` (por defecto sí) admite además . , : ; ¿ ? ¡ ! ( ).
 */
export function validarTexto(
  valor: string | undefined,
  {
    campo,
    max,
    obligatorio,
    mensajeVacio,
    puntuacion = true,
    min,
  }: { campo: string; max: number; obligatorio: boolean; mensajeVacio?: string; puntuacion?: boolean; min?: number },
): string | undefined {
  const texto = (valor ?? "").trim()
  if (!texto) return obligatorio ? (mensajeVacio ?? `${campo} es obligatorio`) : undefined
  if (min != null && texto.length < min) return `${campo} admite entre ${min} y ${max} caracteres (tiene ${texto.length})`
  if (texto.length > max) return `${campo} admite máximo ${max} caracteres (tiene ${texto.length})`
  const invalidos = plainTextInvalidChars(texto, { puntuacion })
  if (invalidos.length > 0) return mensajeCaracteres(campo, invalidos, puntuacion)
  return undefined
}

/** Lleva el foco (y el scroll) al primer control con error (la clave es el id del control). */
export function enfocarPrimerError(errores: ErroresPorCampo) {
  const primero = Object.keys(errores)[0]
  if (!primero) return
  // Tras el re-render que pinta los errores.
  requestAnimationFrame(() => {
    const el = document.getElementById(primero)
    if (!el) return
    el.scrollIntoView({ block: "center", behavior: "smooth" })
    el.focus({ preventScroll: true })
  })
}
