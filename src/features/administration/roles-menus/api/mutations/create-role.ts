import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { Role } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"

function createRole({ name }: { name: string }, req?: AxiosRequestConfig): Promise<Role> {
  return evalCol.postRow<Role>("/roles", { name }, req)
}

interface UseCreateRoleOptions {
  mutationConfig?: MutationConfig<typeof createRoleCola>
}

export function useCreateRole({ mutationConfig }: UseCreateRoleOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRoleCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.roles })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const createRoleCola = encolable({
  kind: "roles-menus.createRole",
  entityKey: porId("roles-menus"),
  describe: () => ({ titulo: "Create role", detalle: "", ruta: "/app" }),
  invalidates: () => [roleMenuKeys.roles],
  send: createRole,
})
