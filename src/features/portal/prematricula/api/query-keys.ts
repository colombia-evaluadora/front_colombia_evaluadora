const all = ["portal-prematricula"] as const
const detalle = (matriculaId: number | "none") => [...all, matriculaId] as const

/** Única fuente de las keys de la prematrícula del portal: cada nivel extiende el anterior. */
export const prematriculaKeys = {
  all,
  /** La prematrícula de una matrícula y lo que cuelga de ella. */
  detalle,
  destinos: (matriculaId: number | "none") => [...detalle(matriculaId), "destinos"] as const,
  ubicaciones: (matriculaId: number | "none", destinoId: number | "none") =>
    [...detalle(matriculaId), "ubicaciones", destinoId] as const,
  hermano: (matriculaId: number | "none", destinoId: number | "none", documento: string) =>
    [...detalle(matriculaId), "hermano", destinoId, documento] as const,
} as const
