import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { esRolDePigse } from "@/lib/rol-de-pigse"

import type { Role } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"

export async function fetchRoles(): Promise<Role[]> {
  const roles = await evalCol.getRows<Role>("/roles")
  return roles.filter((rol) => !esRolDePigse(rol.name))
}

export function useRolesQuery() {
  return useQuery({
    queryKey: roleMenuKeys.roles,
    queryFn: fetchRoles,
    staleTime: Infinity,
  })
}
