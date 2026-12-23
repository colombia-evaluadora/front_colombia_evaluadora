import type { EtiquetaChip } from "@/features/portal/seguimiento/components/chip-estado"
import type { EstadoAccionPlan, EstadoPlan } from "@/features/portal/seguimiento/plan/api/types"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

export const CHIP_PLAN: Record<EstadoPlan, EtiquetaChip> = {
  PROPUESTO: { etiqueta: "Propuesto", tono: "warning" },
  ACTIVO: { etiqueta: "Activo", tono: "info" },
  EN_SEGUIMIENTO: { etiqueta: "En seguimiento", tono: "info" },
  SUPERADO: { etiqueta: "Superado", tono: "success" },
  INCUMPLIDO: { etiqueta: "Incumplido", tono: "neutral" },
  CERRADO_MATRICULA: { etiqueta: "Cerrado", tono: "neutral" },
  ANULADO: { etiqueta: "Anulado", tono: "neutral" },
}

export const CHIP_ACCION: Record<EstadoAccionPlan, EtiquetaChip> = {
  PENDIENTE: { etiqueta: "Pendiente", tono: "info" },
  CUMPLIDA: { etiqueta: "Cumplida", tono: "success" },
  VENCIDA: { etiqueta: "Vencida", tono: "warning" },
}

/** «Acta de acuerdo del 12/03/2027 · versión 1.1». */
export const subtituloPiar = (fechaAcuerdo: string, numero: string) =>
  `Acta de acuerdo del ${fechaOGuion(fechaAcuerdo)} · versión ${numero}`
