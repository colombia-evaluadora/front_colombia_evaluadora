import type { EtiquetaChip } from "@/features/portal/seguimiento/components/chip-estado"
import type { Anotacion, SituacionAnotacion } from "@/features/portal/seguimiento/anotaciones/api/types"

export const ETIQUETA_TIPO: Record<Anotacion["tipo"], string> = {
  ANOTACION: "Anotación",
  RECONOCIMIENTO: "Reconocimiento",
}

export const ETIQUETA_SITUACION: Record<SituacionAnotacion, string> = {
  TIPO_I: "Tipo I",
  TIPO_II: "Tipo II",
  TIPO_III: "Tipo III",
}

/** Chips de la columna Valoración: Positivo/Negativo y, solo en Tipo II y III, la situación. */
export function chipsAnotacion(a: Pick<Anotacion, "valoracion" | "situacion">): EtiquetaChip[] {
  const chips: EtiquetaChip[] = []
  if (a.valoracion === "POSITIVO") chips.push({ etiqueta: "Positivo", tono: "success" })
  if (a.valoracion === "NEGATIVO") chips.push({ etiqueta: "Negativo", tono: "destructive" })
  if (a.situacion && a.situacion !== "TIPO_I") chips.push({ etiqueta: ETIQUETA_SITUACION[a.situacion], tono: "warning" })
  return chips
}

/** «P03 Solidaridad con sus compañeros»; el reconocimiento no tiene código. */
export const tituloAnotacion = (a: Pick<Anotacion, "codigo" | "titulo">) =>
  [a.codigo, a.titulo].filter(Boolean).join(" ")
