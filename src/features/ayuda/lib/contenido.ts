import { armarModulos } from "@/features/ayuda/lib/manuales"

/**
 * Los manuales se empaquetan con la versión (paso 4 de la Sección 13.8): Vite los lee al compilar. No hay carga
 * manual ni edición en línea; un cambio de texto sale en la siguiente versión.
 */
export const ARCHIVOS_MANUALES = import.meta.glob<string>("../manuales/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
})

export const MODULOS_AYUDA = armarModulos(ARCHIVOS_MANUALES)

export function buscarArticulo(moduloSlug: string, articuloSlug: string) {
  const modulo = MODULOS_AYUDA.find((m) => m.slug === moduloSlug)
  return { modulo, articulo: modulo?.articulos.find((a) => a.slug === articuloSlug) }
}
