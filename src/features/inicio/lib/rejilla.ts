import type { Tarjeta } from "@/features/inicio/api/types/inicio"

/** Ancho de la tarjeta en la rejilla: una gráfica con más de 8 elementos ocupa 2 columnas y un mapa de calor, 3. */
export function columnasDe(t: Tarjeta) {
  if (t.grafica?.tipo === "MAPA_CALOR") return 3
  if (t.grafica && t.grafica.categorias.length > 8) return 2
  return 1
}

/** La tarjeta lleva Ver ↗ si tiene vista de origen o desglose (Horas efectivas, por ejemplo, no). */
export const verDisponible = (t: Tarjeta) => t.ver != null
