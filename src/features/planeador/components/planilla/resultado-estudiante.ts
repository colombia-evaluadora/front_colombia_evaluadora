import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { CalificacionEstudiante, EstadoAprobacion } from "@/features/planeador/api/types/calificacion"
import { itemsPonderables, porcentajeFinal } from "@/features/planeador/api/types/calificacion"

export const APROBACION: Record<EstadoAprobacion, { etiqueta: string; color: "warning" | "success" | "destructive" }> = {
  SIN_ENVIAR: { etiqueta: "Sin enviar", color: "warning" },
  PENDIENTE: { etiqueta: "Pendiente de aprobación", color: "warning" },
  APROBADO: { etiqueta: "Aprobado", color: "success" },
  RECHAZADO: { etiqueta: "Rechazado", color: "destructive" },
}

/** «% · nota» actual del estudiante (lo que quedaría sin resultado al eliminar). */
export function valorActualEstudiante(estudiante: CalificacionEstudiante, actividad: Actividad): string {
  const porcentaje = estudiante.calificacion ?? porcentajeFinal(estudiante.notas, itemsPonderables(actividad))
  if (porcentaje == null) return ""
  return estudiante.notaHomologada != null
    ? `${porcentaje} % · ${estudiante.notaHomologada.toFixed(2).replace(".", ",")}`
    : `${porcentaje} %`
}
