const all = ["portal", "postulacion"] as const

/** Única fuente de las keys de la postulación del portal: todo cuelga de la matrícula elegida. */
export const postulacionKeys = {
  all,
  detalle: (matriculaId: number | "none") => [...all, matriculaId] as const,
} as const
