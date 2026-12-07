import { useQuery } from "@tanstack/react-query"

import { navItemsQueryOptions } from "@/features/navigation/api/query/use-nav-items-query"
import { MODULOS_AYUDA } from "@/features/ayuda/lib/contenido"
import { modulosDelPerfil } from "@/features/ayuda/lib/manuales"

/**
 * Módulos de la ayuda que ve la persona: los mismos del menú de su perfil (Sección 13.8, «Etiquetas»). La ayuda no
 * depende de permisos: solo de qué módulos tiene en el menú.
 */
export function useModulosAyuda() {
  const menu = useQuery({
    ...navItemsQueryOptions,
    select: (items) => items.flatMap((i) => [i.url, ...(i.items ?? []).map((s) => s.url)]),
  })
  return { modulos: modulosDelPerfil(MODULOS_AYUDA, menu.data ?? []), isPending: menu.isPending }
}
