import type { UnidadActividad } from "@/features/planeador/api/types/unidad-tematica"

/** Regla 29: el 100 % se reparte por grupo; el Refuerzo no lleva peso. */
export function pesoPorGrupo(vinculadas: Pick<UnidadActividad, "grupo" | "ponderacion" | "esRefuerzo">[]): Map<string, number> {
  const suma = new Map<string, number>()
  for (const a of vinculadas) {
    if (a.esRefuerzo) continue
    suma.set(a.grupo, (suma.get(a.grupo) ?? 0) + a.ponderacion)
  }
  return suma
}

/** Lo que queda sin asignar en el grupo de la actividad si ella deja de contar (Reglas 40-a y 41). */
export function pesoLibreSin(
  suma: Map<string, number>,
  actividad: Pick<UnidadActividad, "grupo" | "ponderacion">,
): number {
  const libre = 100 - ((suma.get(actividad.grupo) ?? 0) - actividad.ponderacion)
  return Math.round(Math.min(100, Math.max(0, libre)) * 100) / 100
}
