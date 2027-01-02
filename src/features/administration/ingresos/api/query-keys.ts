const all = ["ingresos"] as const

export const ingresosKeys = {
  all,
  lista: <P>(params: P) => [...all, "lista", params] as const,
  resumen: <F>(filters: F) => [...all, "resumen", filters] as const,
} as const
