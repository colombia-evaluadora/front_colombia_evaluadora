import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import { ESTADOS_SM_FILTRO } from "@/features/gestion-estudiantil/prevencion/api/ui-mappings"

export const REMISION = "REMISION_ORIENTACION"

export const ETIQUETA_TIPO: Record<string, string> = {
  [REMISION]: "Remisión a orientación",
  SENAL_SALUD_MENTAL: "Señal de salud mental",
  // Rótulo del prototipo G.1.REP.4.
  REPORTE_CONSUMO: "Reporte de consumo",
}

export const TIPOS_REMISION: Opcion[] = Object.entries(ETIQUETA_TIPO).map(([value, label]) => ({ value, label }))

// Códigos fijos y no de catálogo: el filtro `ESTADO` reúne las listas de los tres tipos, que no comparten ids.
const ESTADOS_POR_TIPO: Record<string, Opcion[]> = {
  [REMISION]: [
    { value: "RECIBIDA", label: "Recibida" },
    { value: "ATENDIDA", label: "Atendida" },
  ],
  SENAL_SALUD_MENTAL: ESTADOS_SM_FILTRO,
  REPORTE_CONSUMO: [
    { value: "PENDIENTE_REVISION", label: "Pendiente de revisión" },
    { value: "RECIBIDO", label: "Recibido" },
    { value: "ATENDIDO", label: "Atendido" },
  ],
}

/** Estados del tipo elegido; sin tipo, los de los tres. */
export const estadosDeTipo = (tipo: string): Opcion[] => ESTADOS_POR_TIPO[tipo] ?? Object.values(ESTADOS_POR_TIPO).flat()
