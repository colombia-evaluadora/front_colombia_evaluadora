import { Badge } from "@/components/ui/badge"

import { ETIQUETA_ESTADO_PLANTILLA, type EstadoPlantilla } from "@/features/configuracion-reportes/api/types-plantillas"

/** Estado de un documento de la base o de un modelo gráfico: solo el Activo se genera o se ofrece. */
export function EstadoPlantillaBadge({ estado }: { estado: EstadoPlantilla }) {
  return (
    <Badge variant="soft" color={estado === "ACTIVO" ? "success" : "neutral"}>
      {ETIQUETA_ESTADO_PLANTILLA[estado]}
    </Badge>
  )
}
