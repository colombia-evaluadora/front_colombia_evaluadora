import type { FilaInforme } from "@/features/academic-management/reports/api/types"

/** Celda consolidable: pendiente, sin error de configuración y de período abierto. */
export function celdaConsolidable(
  fila: FilaInforme,
  asignatura: FilaInforme["asignaturas"][number],
  periodosCerrados: number[],
): boolean {
  return (
    fila.modoPeriodo === "real" &&
    !periodosCerrados.includes(fila.periodoId) &&
    !asignatura.errorConfiguracion &&
    (asignatura.estado === "proyectada" || asignatura.estado === "cambio_propuesto")
  )
}
