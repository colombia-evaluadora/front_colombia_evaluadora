import { errorDeUrlHttps } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/url-https"

export const RECURSO_MAX_ITEMS = 10
export const NOMBRE_MIN = 4
export const NOMBRE_MAX = 100

/** Formatos de "Archivo en PC" (Regla 84): los ejecutables quedan fuera. */
export const RECURSO_ARCHIVO_EXTENSIONES_PERMITIDAS = [
  "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
  "jpg", "jpeg", "png", "gif", "mp3", "mp4", "webm", "txt",
]
export const RECURSO_ARCHIVO_ACCEPT_VALIDADO = RECURSO_ARCHIVO_EXTENSIONES_PERMITIDAS.map((ext) => `.${ext}`).join(",")
export const RECURSO_ARCHIVO_MAX_BYTES = 20 * 1024 * 1024

export function extensionDe(nombre: string): string {
  return nombre.split(".").pop()?.toLowerCase() ?? ""
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B"
  const unidades = ["B", "KB", "MB", "GB"]
  const indice = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), unidades.length - 1)
  return `${(bytes / 1024 ** indice).toFixed(indice === 0 ? 0 : 1)} ${unidades[indice]}`
}

/** Motivo por el que el archivo del material se rechaza en el picker (formato o tamaño), o `null` si es válido. */
export function errorArchivoMaterial(file: { name: string; size: number }): string | null {
  const extension = extensionDe(file.name)
  if (!RECURSO_ARCHIVO_EXTENSIONES_PERMITIDAS.includes(extension)) {
    return `Formato ".${extension || "desconocido"}" no permitido. Use: ${RECURSO_ARCHIVO_EXTENSIONES_PERMITIDAS.join(", ")}.`
  }
  return file.size > RECURSO_ARCHIVO_MAX_BYTES ? "El archivo supera el tamaño máximo permitido (20 MB)." : null
}

/** Nombre del material: obligatorio y de 4 a 100 caracteres (el tope lo pone `maxLength`). */
export function errorNombreMaterial(nombre: string): string | undefined {
  const largo = nombre.trim().length
  if (largo === 0) return "Este campo es obligatorio."
  if (largo < NOMBRE_MIN) return `El nombre debe tener entre ${NOMBRE_MIN} y ${NOMBRE_MAX} caracteres.`
  return undefined
}

/**
 * Fuente del material: con «Archivo», el rechazo del picker o la falta de archivo; con enlace, la URL https y,
 * si ya cargó el catálogo, el dominio permitido (`esDominioPermitido` se inyecta para no acoplar la lib a la API).
 */
export function errorFuenteMaterial(
  esArchivo: boolean,
  url: string,
  errorArchivo: string | null,
  dominiosPermitidos: string[] | undefined,
  esDominioPermitido: (url: string, dominios: string[]) => boolean,
): string | undefined {
  if (esArchivo) return errorArchivo ?? (url ? undefined : "Adjunte un archivo.")
  return (
    errorDeUrlHttps(url) ??
    (dominiosPermitidos && !esDominioPermitido(url.trim(), dominiosPermitidos)
      ? "El dominio del enlace no está en la lista de sitios admitidos."
      : undefined)
  )
}
