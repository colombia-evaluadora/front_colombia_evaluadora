import type { EtiquetaChip } from "@/features/portal/seguimiento/components/chip-estado"
import type { Citacion, EstadoCitacion } from "@/features/portal/seguimiento/citaciones/api/types"
import { fechaYHora } from "@/features/portal/seguimiento/utils/fechas"

export const CHIP_CITACION: Record<EstadoCitacion, EtiquetaChip> = {
  PROGRAMADA: { etiqueta: "Programada", tono: "info" },
  CONFIRMADA: { etiqueta: "Confirmada", tono: "success" },
  ASISTIO: { etiqueta: "Asistió", tono: "success" },
  NO_ASISTIO: { etiqueta: "No asistió", tono: "neutral" },
  CANCELADA: { etiqueta: "Cancelada", tono: "neutral" },
}

/** La próxima citación Programada, aún sin pasar, que el acudiente puede confirmar. */
export function citacionPorConfirmar(citaciones: Citacion[], ahora = new Date()) {
  return citaciones
    .filter((c) => c.estado === "PROGRAMADA" && c.puedeConfirmar && new Date(c.fechaHora) >= ahora)
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))[0]
}

/** «Tiene una citación por confirmar: 15/05/2027, 7:00 a. m., Coordinación.» */
export function textoCitacionPorConfirmar(c: Pick<Citacion, "fechaHora" | "lugar">) {
  const lugar = c.lugar.split(",")[0]?.trim()
  return `Tiene una citación por confirmar: ${[fechaYHora(c.fechaHora), lugar].filter(Boolean).join(", ")}.`
}
