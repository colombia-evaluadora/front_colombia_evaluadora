import { Badge } from "@/components/ui/badge"

export type TonoChip = "info" | "success" | "warning" | "neutral" | "destructive"

export interface EtiquetaChip {
  etiqueta: string
  tono: TonoChip
}

/** El texto va en un `span`: `Badge` pasa a minúscula los hijos de tipo string y rompería «Tipo II». */
export function ChipEstado({ etiqueta, tono }: EtiquetaChip) {
  return (
    <Badge variant="soft" color={tono}>
      <span>{etiqueta}</span>
    </Badge>
  )
}
