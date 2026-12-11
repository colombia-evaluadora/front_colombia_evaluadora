/** Avisos cuyo cuerpo trae dos líneas: la primera dice qué pasó y la segunda dónde (A.2.NOT.1). */
const TIPOS_CUERPO_EN_DOS_LINEAS = new Set(["INFORME_DESACTUALIZADO"])

export interface LineasAviso {
  titulo: string
  bajada: string | null
}

/** `null` cuando el aviso se pinta como siempre: otro tipo, o un cuerpo de una sola línea (avisos viejos). */
export function lineasAviso(n: { tipo: string; cuerpo: string | null | undefined }): LineasAviso | null {
  if (!TIPOS_CUERPO_EN_DOS_LINEAS.has(n.tipo) || !n.cuerpo) return null
  const [primera, ...resto] = n.cuerpo.split("\n").map((l) => l.trim()).filter(Boolean)
  if (!primera || resto.length === 0) return null
  return { titulo: primera, bajada: resto.join(" · ") }
}
