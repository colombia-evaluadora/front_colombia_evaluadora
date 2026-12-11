import { abreviarEstadoMatricula } from "@/features/planeador/lib/estado-matricula"

/** Regla 36: «(Ret)», «(Pro)»… junto al nombre; Cursando (o sin estado) no lleva marca. */
export function formatoEstadoMatricula(estado: string | null | undefined): string | null {
  const abreviatura = abreviarEstadoMatricula(estado)
  if (abreviatura == null || estado?.trim().toLowerCase() === "cursando") return null
  return `(${abreviatura})`
}
