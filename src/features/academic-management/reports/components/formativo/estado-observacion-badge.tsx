import { Badge } from "@/components/ui/badge"

import { OBS_DEFINIDA } from "@/features/academic-management/reports/utils/agrupar-formativo"

/** El texto lo manda el back (Definida / Pendiente por definir / Desactualizada); solo Definida es éxito. */
export function EstadoObservacionBadge({ estado }: { estado: string }) {
  return (
    <Badge variant="soft" color={estado === OBS_DEFINIDA ? "success" : "warning"}>
      {estado}
    </Badge>
  )
}

export function EstadoPeriodoBadge({ estado }: { estado: string }) {
  return (
    <Badge variant="soft" color={estado === "Abierto" ? "info" : "neutral"}>
      {estado}
    </Badge>
  )
}
