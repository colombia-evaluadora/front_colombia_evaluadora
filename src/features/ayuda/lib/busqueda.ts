import type { Articulo, ModuloAyuda } from "@/features/ayuda/lib/manuales"

/** Sin tildes ni mayúsculas, para comparar. Conserva el largo: cada letra base queda en su posición. */
export function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
}

/** Texto plano del markdown: sin marcas, para buscar y armar el fragmento. */
export function textoPlano(md: string) {
  return md
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

export interface ResultadoBusqueda {
  articulo: Articulo
  /** Fragmento con «…» y la coincidencia separada para resaltarla. */
  antes: string
  coincidencia: string
  despues: string
}

const MARGEN = 70

/**
 * Busca en los artículos de los módulos del perfil (nunca en los demás). Primero los que lo tienen en el título.
 * Un módulo sin manual no tiene artículos, así que no aparece.
 */
export function buscarEnAyuda(modulos: ModuloAyuda[], consulta: string): ResultadoBusqueda[] {
  const q = normalizar(consulta.trim())
  if (!q) return []
  const conTitulo: ResultadoBusqueda[] = []
  const resto: ResultadoBusqueda[] = []
  for (const m of modulos) {
    for (const a of m.articulos) {
      const texto = textoPlano(a.cuerpo)
      const enTitulo = normalizar(a.titulo).includes(q)
      const i = normalizar(texto).indexOf(q)
      if (i < 0 && !enTitulo) continue
      const r: ResultadoBusqueda =
        i < 0
          ? { articulo: a, antes: "", coincidencia: "", despues: texto.slice(0, MARGEN * 2) + (texto.length > MARGEN * 2 ? "…" : "") }
          : {
              articulo: a,
              antes: (i > MARGEN ? "…" : "") + texto.slice(Math.max(0, i - MARGEN), i),
              coincidencia: texto.slice(i, i + q.length),
              despues: texto.slice(i + q.length, i + q.length + MARGEN) + (i + q.length + MARGEN < texto.length ? "…" : ""),
            }
      ;(enTitulo ? conTitulo : resto).push(r)
    }
  }
  return [...conTitulo, ...resto]
}
