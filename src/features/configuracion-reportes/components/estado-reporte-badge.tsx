import { Badge } from "@/components/ui/badge"

import { ETIQUETA_ESTADO_REPORTE, type EstadoReporte } from "@/features/configuracion-reportes/api/types-reportes-externos"

/** Borrador y Inactivo en gris; solo el Activo se ofrece para generar (verde). */
export function EstadoReporteBadge({ estado }: { estado: EstadoReporte }) {
  return (
    <Badge variant="soft" color={estado === "ACTIVO" ? "success" : "neutral"}>
      {ETIQUETA_ESTADO_REPORTE[estado]}
    </Badge>
  )
}
