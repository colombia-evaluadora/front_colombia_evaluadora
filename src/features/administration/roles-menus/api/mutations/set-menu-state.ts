import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { UpdateRoleMenusResult } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"
import { navigationKeys } from "@/features/navigation/api/query-keys"

function setMenuState({ id, activo }: { id: number; activo: boolean }, req?: AxiosRequestConfig): Promise<UpdateRoleMenusResult> {
  return evalCol.putRow<UpdateRoleMenusResult>(`/menus/${id}/estado`, { activo }, req)
}

interface UseSetMenuStateOptions {
  mutationConfig?: MutationConfig<typeof setMenuStateCola>
}

export function useSetMenuState({ mutationConfig }: UseSetMenuStateOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setMenuStateCola,
    ...rest,
    onSuccess: (...args) => {
      // Un menú inactivo sale de las vistas base de los roles y del menú lateral.
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.menus.all })
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.roleMenus.all })
      queryClient.invalidateQueries({ queryKey: navigationKeys.menu })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setMenuStateCola = encolable({
  kind: "roles-menus.setMenuState",
  entityKey: porId("roles-menus"),
  describe: () => ({ titulo: "Set menu state", detalle: "", ruta: "/app" }),
  invalidates: () => [roleMenuKeys.menus.all, roleMenuKeys.roleMenus.all, navigationKeys.menu],
  send: setMenuState,
})
