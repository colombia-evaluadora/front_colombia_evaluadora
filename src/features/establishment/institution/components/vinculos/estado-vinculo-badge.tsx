import { Badge } from "@/components/ui/badge"

import type { EstadoVinculo } from "@/features/establishment/institution/api/schema"
import { ESTADO_VINCULO_UI } from "@/features/establishment/institution/utils/vinculos"

export function EstadoVinculoBadge({ estado }: { estado: EstadoVinculo }) {
  return (
    <Badge variant="soft" color={ESTADO_VINCULO_UI[estado].color}>
      {ESTADO_VINCULO_UI[estado].label}
    </Badge>
  )
}
