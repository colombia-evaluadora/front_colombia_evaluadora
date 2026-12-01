import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { UpdateRoleMenusResult } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"
import { navigationKeys } from "@/features/navigation/api/query-keys"

interface UpdateRoleMenusInput {
  roleId: number
  menus: { id: number; soloLectura: boolean; guardar?: boolean; eliminar?: boolean }[]
}

function updateRoleMenus({
  roleId,
  menus,
}: UpdateRoleMenusInput, req?: AxiosRequestConfig): Promise<UpdateRoleMenusResult> {
  return evalCol.putRow<UpdateRoleMenusResult>(`/roles/${roleId}/menus`, { menus }, req)
}

interface UseUpdateRoleMenusOptions {
  mutationConfig?: MutationConfig<typeof updateRoleMenusCola>
}

export function useUpdateRoleMenus({ mutationConfig }: UseUpdateRoleMenusOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateRoleMenusCola,
    ...mutationConfig,
    onSuccess: (data, variables, ...rest) => {
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.roleMenus.detalle(variables.roleId) })
      // El menú lateral del usuario sale del mismo catálogo: si cambian los
      // permisos de su rol, hay que volver a pedirlo.
      queryClient.invalidateQueries({ queryKey: navigationKeys.menu })
      mutationConfig?.onSuccess?.(data, variables, ...rest)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const updateRoleMenusCola = encolable({
  kind: "roles-menus.updateRoleMenus",
  entityKey: porId("roles-menus"),
  describe: () => ({ titulo: "Update role menus", detalle: "", ruta: "/app" }),
  invalidates: () => [navigationKeys.menu],
  send: updateRoleMenus,
})
