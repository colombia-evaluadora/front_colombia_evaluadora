import { Badge } from "@/components/ui/badge"

import type { EstadoIngreso } from "@/features/administration/ingresos/api/types/ingreso"

const INSIGNIA = {
  RECIENTE: { texto: "Ingresó", color: "success" },
  AUSENTE: { texto: "Más de 30 días", color: "warning" },
  NUNCA: { texto: "Nunca", color: "destructive" },
  SIN_REGISTRO: { texto: "Sin registro", color: "neutral" },
} as const satisfies Record<EstadoIngreso, { texto: string; color: string }>

export function EstadoIngresoBadge({ estado }: { estado: EstadoIngreso }) {
  return (
    <Badge variant="soft" color={INSIGNIA[estado].color}>
      {INSIGNIA[estado].texto}
    </Badge>
  )
}
