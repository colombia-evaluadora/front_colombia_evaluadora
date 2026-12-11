import { Badge } from "@/components/ui/badge"

import type { EstadoCiclo, EstadoEtapa, EstadoEvaluacion, EstadoRecurso, EstadoSolicitud } from "@/features/evaluacion-desempeno/api/types"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"

type Color = "success" | "info" | "warning" | "neutral"

const COLOR_CICLO: Record<EstadoCiclo, Color> = { PROGRAMADO: "neutral", ABIERTO: "success", CERRADO: "neutral" }
const COLOR_ETAPA: Record<EstadoEtapa, Color> = { PROGRAMADA: "neutral", EN_CURSO: "info", TERMINADA: "success" }
const COLOR_EVALUACION: Record<EstadoEvaluacion, Color> = {
  EN_SEGUIMIENTO: "info",
  VALORADA: "info",
  NOTIFICADA: "warning",
  EN_RECURSO: "warning",
  EN_FIRME: "success",
  EXCLUIDA: "neutral",
  ANULADA: "neutral",
}

/**
 * Etiquetas de estado del módulo (CLAUDE.md §13: `Badge variant="soft"` con el texto directo). El texto sale de la
 * lista de valores; los colores siguen el prototipo (Abierto verde, Cerrado gris, En seguimiento azul…).
 */
export function EstadoCicloBadge({ estado }: { estado: EstadoCiclo }) {
  const { etiqueta } = useLista("ED_ESTADO_CICLO")
  return (
    <Badge variant="soft" color={COLOR_CICLO[estado]}>
      {etiqueta(estado)}
    </Badge>
  )
}

export function EstadoEtapaBadge({ estado }: { estado: EstadoEtapa }) {
  const { etiqueta } = useLista("ED_ESTADO_ETAPA")
  return (
    <Badge variant="soft" color={COLOR_ETAPA[estado]}>
      {etiqueta(estado)}
    </Badge>
  )
}

export function EstadoEvaluacionBadge({ estado }: { estado: EstadoEvaluacion }) {
  const { etiqueta } = useLista("ED_ESTADO_EVALUACION")
  return (
    <Badge variant="soft" color={COLOR_EVALUACION[estado]}>
      {etiqueta(estado)}
    </Badge>
  )
}


/** Estado de un recurso (D.3.REC.1 y 5): Presentado en amarillo y Resuelto en verde, como el prototipo. */
export function EstadoRecursoBadge({ estado }: { estado: EstadoRecurso }) {
  const { etiqueta } = useLista("ED_ESTADO_RECURSO")
  return (
    <Badge variant="soft" color={estado === "PRESENTADO" ? "warning" : "success"}>
      {etiqueta(estado)}
    </Badge>
  )
}

/** Estado de una solicitud sobre el evaluador (D.3.SOL.1): Presentada en amarillo y Decidida en verde. */
export function EstadoSolicitudBadge({ estado }: { estado: EstadoSolicitud }) {
  const { etiqueta } = useLista("ED_ESTADO_SOLICITUD")
  return (
    <Badge variant="soft" color={estado === "PRESENTADA" ? "warning" : "success"}>
      {etiqueta(estado)}
    </Badge>
  )
}
