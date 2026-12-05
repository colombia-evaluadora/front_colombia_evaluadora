import { invalidFileType } from "@/lib/forms/messages"

/** Peso con un decimal y coma, como lo escribe el prototipo: "12,4 MB" (sin ",0"). */
export function pesoEnMb(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  return `${mb.toFixed(1).replace(/\.0$/, "").replace(".", ",")} MB`
}

/**
 * Lo que no sirve del archivo elegido, con el texto de los mensajes de archivos (E.3.DOC.2a): vacío, tipo o peso.
 * `null` si sirve o si aún no hay archivo (eso lo dice el obligatorio). El back vuelve a validar tipo y peso.
 */
export function problemaArchivo(
  file: File | null | undefined,
  { extensions, maxMb, tipos }: { extensions: readonly string[]; maxMb: number; tipos: string },
): string | null {
  if (!file) return null
  if (file.size === 0) return "El archivo está vacío."
  const extension = file.name.split(".").pop()?.toLowerCase() ?? ""
  if (!extensions.includes(extension)) return invalidFileType(tipos)
  if (file.size > maxMb * 1024 * 1024)
    return `El archivo pesa ${pesoEnMb(file.size)}; el máximo es ${maxMb} MB.`
  return null
}
