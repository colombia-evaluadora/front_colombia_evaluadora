import { queryClient } from "@/lib/query-client"
import { manualesAyudaQueryOptions } from "@/features/ayuda/api/manuales"

/** Para las migas: lee los manuales ya cargados en caché (las migas son síncronas). */
export function buscarArticulo(moduloSlug: string, articuloSlug?: string) {
  const modulos = queryClient.getQueryData(manualesAyudaQueryOptions.queryKey)?.modulos ?? []
  const modulo = modulos.find((m) => m.slug === moduloSlug)
  return { modulo, articulo: articuloSlug ? modulo?.articulos.find((a) => a.slug === articuloSlug) : undefined }
}
