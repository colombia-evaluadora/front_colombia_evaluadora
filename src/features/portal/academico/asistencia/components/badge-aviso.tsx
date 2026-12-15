import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { EstadoAviso } from "@/features/portal/academico/api/types"

const ESTADOS = {
  POR_REVISAR: { texto: "Por revisar", color: "warning" },
  ACEPTADA: { texto: "Aceptada", color: "success" },
  RECHAZADA: { texto: "Rechazada", color: "destructive" },
} as const

/** Estado del aviso del acudiente; el motivo de un rechazo sale en un tooltip que también abre con foco. */
export function BadgeAviso({ estado, motivo }: { estado: EstadoAviso | null; motivo: string | null }) {
  if (!estado) return null
  const { texto, color } = ESTADOS[estado]
  const badge = (
    <Badge variant="soft" color={color}>
      {texto}
    </Badge>
  )
  if (estado !== "RECHAZADA" || !motivo) return badge
  return (
    <Tooltip>
      <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50" />}>
        {badge}
      </TooltipTrigger>
      <TooltipContent>{motivo}</TooltipContent>
    </Tooltip>
  )
}
