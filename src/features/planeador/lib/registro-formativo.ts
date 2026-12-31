import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { tieneResultadoReal } from "@/features/planeador/api/types/calificacion"
import { OBSERVACION_MAX_CARACTERES } from "@/features/planeador/lib/observacion"

export const OBSERVACION_MIN_CARACTERES = 10

/** «55 % · Bajo»; `null` si el estudiante no tenía nota. */
export function textoNotaAnterior(
  calificacion: number | null | undefined,
  valoracion?: string | null,
): string | null {
  if (calificacion == null) return null
  return [`${String(calificacion).replace(".", ",")} %`, valoracion?.trim()].filter(Boolean).join(" · ")
}

export const AYUDA_NOTA_ANTERIOR = "Nota puesta cuando el Referente era Evaluativo. Se conserva en solo lectura."

export interface EstadoFormativo {
  etiqueta: string
  color: "neutral" | "success" | "warning"
}

export function esNoAsistido(estudiante: CalificacionEstudiante): boolean {
  return (
    estudiante.estadoResultado?.startsWith("NO_ASISTIO") === true ||
    (estudiante.asistencia.estado === "no-asistio" && !tieneResultadoReal(estudiante))
  )
}

/** Estado de la tarjeta del Registro de resultados formativo (Regla 64). */
export function estadoFormativo(estudiante: CalificacionEstudiante): EstadoFormativo {
  if (estudiante.noPresento === true) return { etiqueta: "No presentó", color: "neutral" }
  if (esNoAsistido(estudiante)) return { etiqueta: "No asistido", color: "neutral" }
  if (estudiante.registrado || Boolean(estudiante.observacion?.trim())) {
    return { etiqueta: "Registrado", color: "success" }
  }
  return { etiqueta: "Pendiente de registro", color: "warning" }
}

/** Mensaje de por qué la observación no se puede guardar; `null` = válida o vacía. */
export function errorObservacion(texto: string): string | null {
  const largo = texto.trim().length
  if (largo === 0) return null
  if (largo < OBSERVACION_MIN_CARACTERES) return `Escriba al menos ${OBSERVACION_MIN_CARACTERES} caracteres.`
  if (largo > OBSERVACION_MAX_CARACTERES) return `Máximo ${OBSERVACION_MAX_CARACTERES} caracteres.`
  return null
}
