export const URL_HTTPS_MIN = 12
export const URL_HTTPS_MAX = 2048

/**
 * Regla 84: solo `https`, de 12 a 2048 caracteres (`javascript:` y `data:` caen en el esquema). Devuelve el
 * mensaje o `undefined`. El dominio permitido lo valida aparte cada sección.
 */
export function errorDeUrlHttps(value: string): string | undefined {
  const url = value.trim()
  if (!url) return "Este campo es obligatorio."
  if (url.length < URL_HTTPS_MIN || url.length > URL_HTTPS_MAX) {
    return `El enlace debe tener entre ${URL_HTTPS_MIN} y ${URL_HTTPS_MAX} caracteres.`
  }
  try {
    if (new URL(url).protocol !== "https:") return "El enlace debe empezar con https://."
  } catch {
    return "El enlace no es una URL válida."
  }
  return undefined
}
