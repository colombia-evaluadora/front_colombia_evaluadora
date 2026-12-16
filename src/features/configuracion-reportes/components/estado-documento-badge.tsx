import { Badge } from "@/components/ui/badge"

import { ETIQUETA_ESTADO_DOCUMENTO, type EstadoDocumento } from "@/features/configuracion-reportes/api/types"

/** Base (neutro) usa la plantilla base; Ajustado (informativo) es el que el establecimiento cambió (R.1.LIS.1). */
export function EstadoDocumentoBadge({ estado }: { estado: EstadoDocumento }) {
  return (
    <Badge variant="soft" color={estado === "AJUSTADO" ? "success" : "neutral"}>
      {ETIQUETA_ESTADO_DOCUMENTO[estado]}
    </Badge>
  )
}
