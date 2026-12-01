import type { FiltrosTiempo } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

const all = ["convivencia", "tiempo"] as const

/** Bajo `convivencia`: una mutación de casos también refresca las lecturas del tiempo. */
export const tiempoKeys = {
  all,
  acceso: (est: number | null) => [...all, "acceso", est] as const,
  bloque: (bloque: string, est: number | null, f: FiltrosTiempo) => [...all, "bloque", bloque, est, f] as const,
  parametros: (est: number | null) => [...all, "parametros", est] as const,
  opcionesGrupos: () => [...all, "opciones-grupos"] as const,
  periodos: (sede: number | null, anio: number | null) => [...all, "periodos", sede, anio] as const,
  tarjeta: (est: number | null, semanas: number) => [...all, "tarjeta", est, semanas] as const,
} as const
