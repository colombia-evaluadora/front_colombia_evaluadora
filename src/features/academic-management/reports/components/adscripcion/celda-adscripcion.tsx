import type { AdscripcionNota } from "@/features/academic-management/reports/api/types/externa"
import { celdaAdscripcion } from "@/features/academic-management/reports/utils/formato-externa"

interface CeldaAdscripcionProps {
  nota: AdscripcionNota | undefined
  esFinal: boolean
}

export function CeldaAdscripcion({ nota, esFinal }: CeldaAdscripcionProps) {
  const celda = celdaAdscripcion(nota, esFinal)
  if (celda.tipo === "vacia") return <span className="text-muted-foreground">{celda.texto}</span>
  if (celda.tipo === "pendiente") return <span className="text-muted-foreground italic">{celda.texto}</span>
  return <span>{celda.texto}</span>
}
