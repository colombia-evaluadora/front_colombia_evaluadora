const all = ["portal", "constancia"] as const

export const constanciaKeys = {
  all,
  detalle: (matriculaId: number | "none") => [...all, matriculaId] as const,
} as const
