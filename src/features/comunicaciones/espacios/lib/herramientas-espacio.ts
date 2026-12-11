import type { HerramientaDisponible, HerramientaEspacio } from "@/features/comunicaciones/espacios/api/types"

/**
 * Herramientas que se mandan al guardar el espacio (Bloque 4 del Planeador y diálogo Herramientas): solo las
 * marcadas que siguen disponibles. Una externa (documentos, sesiones, pizarra) cuyo proveedor el
 * establecimiento quitó ya no sale en `disponibles` ni se puede volver a guardar (Regla 57,
 * fn_espacio_validar_herramientas responde 400): reenviarla, sin casilla visible para desmarcarla,
 * dejaría el formulario sin poder guardarse.
 */
export function herramientasParaGuardar(
  elegidas: readonly HerramientaEspacio[],
  disponibles: readonly HerramientaDisponible[] | null | undefined,
): HerramientaEspacio[] {
  const validas = new Set((disponibles ?? []).map((h) => h.codigo))
  return elegidas.filter((h) => validas.has(h))
}
