import type { MetodoCalculo } from "@/features/planeador/api/types/unidad-tematica"
import { articuloDefinidoRotulo, pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"

/**
 * `METODO_CALCULO_INFO` con el rótulo real de la actividad (Regla 13) en vez
 * de "actividad(es)" fijo — lo usa el form de la unidad, donde el rótulo ya
 * está resuelto por Grado/Asignatura. `METODO_CALCULO_INFO` se conserva tal
 * cual para el form de actividad, que tiene su propio tratamiento.
 */
/**
 * Nombre de la forma de cálculo del catálogo (`CALCULO_DEFINITIVA`) dicho con el rótulo de la actividad: el
 * catálogo trae «Actividades» fijo.
 */
export function formaCalculoConRotulo(nombre: string | null | undefined, rotuloActividad: string): string | undefined {
  if (!nombre) return undefined
  const lower = nombre.toLowerCase()
  const metodo: MetodoCalculo = lower.includes("promediar")
    ? "Promedio simple"
    : lower.includes("suma")
      ? "Suma de puntos"
      : "Ponderado"
  return metodoCalculoInfo(rotuloActividad)[metodo].label
}

export function metodoCalculoInfo(
  rotuloActividad: string,
): Record<MetodoCalculo, { label: string; description: string }> {
  const lower = rotuloActividad.charAt(0).toLowerCase() + rotuloActividad.slice(1)
  const plural = pluralizarRotulo(lower)
  const todas = articuloDefinidoRotulo(rotuloActividad) === "el" ? "todos los" : "todas las"
  return {
    Ponderado: {
      label: `Ponderar ${plural}`,
      description: `Cada ${lower} tiene un porcentaje asignado según su peso.`,
    },
    "Promedio simple": {
      label: `Promediar ${plural}`,
      description: `Se calcula el promedio aritmético de ${todas} ${plural}`,
    },
    "Suma de puntos": {
      label: `Sumatoria de ${plural}`,
      description: `Se suman los puntajes obtenidos en ${todas} ${plural}`,
    },
  }
}
