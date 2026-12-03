import { Badge } from "@/components/ui/badge"

import type { EstadoSesion } from "@/features/gestion-estudiantil/convivencia/api/comite-types"

const COLOR: Record<EstadoSesion, "info" | "success" | "neutral"> = {
  CONVOCADA: "info",
  REALIZADA: "success",
  CANCELADA: "neutral",
}

const NOMBRE: Record<EstadoSesion, string> = {
  CONVOCADA: "Convocada",
  REALIZADA: "Realizada",
  CANCELADA: "Cancelada",
}

/** Estado de la sesión del Comité. Sin estado (backend viejo) es una sesión Realizada. */
export function BadgeEstadoSesion({ estado, nombre }: { estado?: EstadoSesion; nombre?: string }) {
  const e = estado ?? "REALIZADA"
  return (
    <Badge variant="soft" color={COLOR[e]}>
      <span>{nombre ?? NOMBRE[e]}</span>
    </Badge>
  )
}
