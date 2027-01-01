import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import type { MenuCatalogNode } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"
import { esMenuDePigse } from "@/features/navigation/lib/menus-de-pigse"

/** Catálogo con los menús inactivos: lo que administra la pestaña Módulos y submódulos. */
export function fetchMenuCatalog(): Promise<MenuCatalogNode[]> {
  return evalCol.getRows<MenuCatalogNode>("/menus/catalogo")
}

export function useMenuCatalogQuery() {
  return useQuery({
    queryKey: roleMenuKeys.menus.catalogo,
    queryFn: fetchMenuCatalog,
    select: (menus) => menus.filter((menu) => !esMenuDePigse(menu)),
    // Las mutaciones de menús invalidan `menus.all`, de la que cuelga esta clave.
    staleTime: Infinity,
  })
}
