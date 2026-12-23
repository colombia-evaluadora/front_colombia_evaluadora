import type { EtiquetaChip } from "@/features/portal/seguimiento/components/chip-estado"
import type { EstadoProceso } from "@/features/portal/seguimiento/procesos/api/types"

export const CHIP_PROCESO: Record<EstadoProceso, EtiquetaChip> = {
  EN_DESCARGOS: { etiqueta: "En descargos", tono: "info" },
  POR_DECIDIR: { etiqueta: "Por decidir", tono: "info" },
  DECIDIDO: { etiqueta: "Decidido", tono: "warning" },
  EN_RECURSO: { etiqueta: "En recurso", tono: "info" },
  EN_FIRME: { etiqueta: "En firme", tono: "neutral" },
  ARCHIVADO: { etiqueta: "Archivado", tono: "neutral" },
  CERRADO: { etiqueta: "Cerrado", tono: "neutral" },
}

/** Los dos recursos que proceden: reposición ante quien decidió y apelación ante el Rector (texto propio, a confirmar). */
export function textoRecursos(instancia: string, plazoDias: number) {
  const ante = instancia.trim() || "Coordinador"
  const recursos = /rector/i.test(ante)
    ? `reposición ante el ${ante}`
    : `reposición ante el ${ante} o apelación ante el Rector`
  const plazo = plazoDias === 1 ? "del día hábil siguiente" : `de los ${plazoDias} días hábiles siguientes`
  return `Puede presentar, por escrito, ${recursos}, dentro ${plazo} a la notificación.`
}

/** «Cargo probado: 1» o «Cargos probados: 1, 2». */
export function textoCargosProbados(orden: number[]) {
  if (orden.length === 0) return "Ningún cargo probado"
  return `${orden.length === 1 ? "Cargo probado" : "Cargos probados"}: ${orden.join(", ")}`
}
