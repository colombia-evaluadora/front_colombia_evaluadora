import { useQuery } from "@tanstack/react-query"

import { navItemsQueryOptions } from "@/features/navigation/api/query/use-nav-items-query"
import { manualesAyudaQueryOptions } from "@/features/ayuda/api/manuales"
import { modulosDelPerfil } from "@/features/ayuda/lib/manuales"

/** Módulos de la ayuda que ve la persona: los del menú de su perfil (Sección 13.8), sin mirar permisos. */
export function useModulosAyuda() {
  const menu = useQuery({
    ...navItemsQueryOptions,
    select: (items) => items.flatMap((i) => [i.url, ...(i.items ?? []).map((s) => s.url)]),
  })
  const manuales = useQuery(manualesAyudaQueryOptions)
  return {
    modulos: modulosDelPerfil(manuales.data?.modulos ?? [], menu.data ?? []),
    actualizada: manuales.data?.actualizada ?? null,
    isPending: menu.isPending || manuales.isPending,
  }
}
