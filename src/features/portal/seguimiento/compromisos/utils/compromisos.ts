import type { EtiquetaChip } from "@/features/portal/seguimiento/components/chip-estado"
import type { EstadoCompromiso, TipoCompromiso } from "@/features/portal/seguimiento/compromisos/api/types"

export const TITULO_COMPROMISO: Record<TipoCompromiso, string> = {
  ACADEMICO: "Compromiso académico",
  CONVIVENCIA: "Compromiso de convivencia",
}

export const CHIP_COMPROMISO: Record<EstadoCompromiso, EtiquetaChip> = {
  PENDIENTE_ACEPTACION: { etiqueta: "Pendiente de aceptación", tono: "warning" },
  VIGENTE: { etiqueta: "Vigente", tono: "info" },
  CUMPLIDO: { etiqueta: "Cumplido", tono: "success" },
  INCUMPLIDO: { etiqueta: "Incumplido", tono: "neutral" },
}
