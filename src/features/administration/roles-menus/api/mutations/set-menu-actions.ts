import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { UpdateRoleMenusResult } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"

/** Acciones que tiene la vista (TMENU.ADMITE_GUARDAR / ADMITE_ELIMINAR, V303). */
export interface MenuActions {
  guardar: boolean
  eliminar: boolean
}

function setMenuActions({ id, ...actions }: MenuActions & { id: number }, req?: AxiosRequestConfig): Promise<UpdateRoleMenusResult> {
  return evalCol.putRow<UpdateRoleMenusResult>(`/menus/${id}/acciones`, actions, req)
}

interface UseSetMenuActionsOptions {
  mutationConfig?: MutationConfig<typeof setMenuActionsCola>
}

export function useSetMenuActions({ mutationConfig }: UseSetMenuActionsOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: setMenuActionsCola,
    ...rest,
    onSuccess: (...args) => {
      // Una acción que la vista deja de tener sale de los permisos de los roles.
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.menus.all })
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.roleMenus.all })
      onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const setMenuActionsCola = encolable({
  kind: "roles-menus.setMenuActions",
  entityKey: porId("roles-menus"),
  describe: () => ({ titulo: "Set menu actions", detalle: "", ruta: "/app" }),
  invalidates: () => [roleMenuKeys.menus.all, roleMenuKeys.roleMenus.all],
  send: setMenuActions,
})
