/** Textos públicos (Administración del Sistema, Sección 13.9; Reglas 38 y 39). */

/** Los dos textos de las páginas públicas de información (Sección 13.7). */
export const TEXTOS = ["politica", "ayuda"] as const
export type TextoPublico = (typeof TEXTOS)[number]

export const TEXTO_LABELS: Record<TextoPublico, string> = {
  politica: "Política de tratamiento de datos",
  ayuda: "Ayuda pública",
}

/** Nombre de la página pública que muestra la versión vigente. */
export const PAGINA_PUBLICA: Record<TextoPublico, string> = {
  politica: "Política de tratamiento de datos",
  ayuda: "Ayuda",
}

/**
 * Borrador (se modifica y se publica), Vigente (la que muestra la página pública) y Anterior (reemplazada). Una
 * versión publicada con «Vigente desde» futuro queda Programada hasta esa fecha: el informe dice que «al llegar la
 * fecha» pasa a Vigente, pero no le da nombre a la espera.
 */
export type EstadoVersion = "BORRADOR" | "PROGRAMADA" | "VIGENTE" | "ANTERIOR"

export const ESTADO_VERSION_LABELS: Record<EstadoVersion, string> = {
  BORRADOR: "Borrador",
  PROGRAMADA: "Programada",
  VIGENTE: "Vigente",
  ANTERIOR: "Anterior",
}

export interface VersionTexto {
  pkVersion: number
  texto: TextoPublico
  /** La asigna el sistema, en orden. */
  version: number
  estado: EstadoVersion
  resumen: string
  /** HTML del editor; se muestra siempre pasado por `htmlSeguro`. */
  contenido: string
  /** yyyy-MM-dd; null en un borrador. */
  vigenteDesde: string | null
  /** null en un borrador (se decide al publicar). */
  requiereAceptacion: boolean | null
  modificadoPor: string
}

export interface Resultado<T> {
  resultado: T
}

export const LIMITES = { resumen: 200, contenido: 20_000 } as const

export const MENSAJES = {
  borrador: "Borrador guardado.",
  publicada: "Versión publicada.",
  programada: (fecha: string) => `Versión publicada. Será la vigente desde el ${fecha}.`,
  unBorrador: "Ya hay un borrador de este texto: modifíquelo o publíquelo antes de crear otro.",
} as const
