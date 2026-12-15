const all = ["portal-encuestas"] as const

/** Única fuente de las keys de las encuestas del portal: cada nivel extiende el anterior. */
export const encuestasPortalKeys = {
  all,
  detalle: (encuestaId: number, matriculaId: number | "none") => [...all, encuestaId, matriculaId] as const,
} as const
