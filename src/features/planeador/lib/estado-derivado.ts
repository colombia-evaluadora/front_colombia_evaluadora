import type { ActividadStatus } from "@/features/planeador/api/types/actividad"

/**
 * Los 5 estados de la Regla 93 que deriva el backend para `/actividades`,
 * `/actividades/mias` y `/actividades/calendario`. `SIN_PROGRAMAR` (y cualquier
 * valor desconocido) cae en "programada".
 */
export function estadoDerivadoToStatus(estado: string): ActividadStatus {
  switch (estado) {
    case "PENDIENTE_POR_EVALUAR":
      return "por-calificar"
    case "EN_EVALUACION":
      return "en-curso"
    case "FINALIZADA":
      return "completada"
    case "VENCIDA":
      return "retrasada"
    case "PROGRAMADA":
    case "SIN_PROGRAMAR":
    default:
      return "programada"
  }
}

/** Inverso — arma el `estados` de la query desde la clave de la URL o del contador. */
export function statusToEstadoDerivado(status: ActividadStatus): string {
  switch (status) {
    case "programada":
      return "PROGRAMADA"
    case "en-curso":
      return "EN_EVALUACION"
    case "por-calificar":
      return "PENDIENTE_POR_EVALUAR"
    case "retrasada":
      return "VENCIDA"
    case "completada":
      return "FINALIZADA"
  }
}

const CLAVES_NUEVAS: readonly string[] = ["programada", "en-curso", "por-calificar", "retrasada", "completada"]

const ALIAS_URL_VIEJA: Record<string, ActividadStatus> = {
  pending: "por-calificar",
  "in-progress": "en-curso",
  completed: "completada",
  cancelled: "retrasada",
}

/** `?estado=` de una URL guardada: las claves viejas pasan a su equivalente nueva; lo desconocido se descarta. */
export function normalizarEstadoUrl(valor: string | undefined): ActividadStatus | undefined {
  if (!valor) return undefined
  if (CLAVES_NUEVAS.includes(valor)) return valor as ActividadStatus
  return ALIAS_URL_VIEJA[valor]
}
