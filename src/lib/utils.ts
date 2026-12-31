import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Solo presentación: inicial mayúscula y resto minúscula.
export function toSentenceCase(value: string): string {
  const lower = value.toLowerCase()
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

const PARTICULAS = new Set(["de", "del", "la", "las", "los", "el", "y", "e", "en"])
const SIGLA = /^(\p{L}\.)+$|^(ie|cer|ier|cei)$/iu

// Solo presentación: los registros antiguos vienen en mayúsculas sostenidas; los demás se muestran como se escribieron.
export function nombrePropio(value: string): string {
  if (value !== value.toUpperCase()) return value
  return value
    .split(/(\s+)/)
    .map((palabra, i) => {
      if (SIGLA.test(palabra)) return palabra
      const minuscula = palabra.toLowerCase()
      if (i > 0 && PARTICULAS.has(minuscula)) return minuscula
      return minuscula.replace(/\p{L}/u, (letra) => letra.toUpperCase())
    })
    .join("")
}
