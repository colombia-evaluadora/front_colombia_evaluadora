import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { UpdateRoleMenusResult } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"
import { navigationKeys } from "@/features/navigation/api/query-keys"

/**
 * Baja del menú. No es un DELETE: el backend expone un soft-delete en cascada
 * (el grupo se lleva a sus ítems) bajo `PUT /menus/{id}/eliminar`, que responde
 * `{status, message}`. Un id inexistente da 404, no un `status: "error"`.
 */
function deleteMenu({ id }: { id: number }, req?: AxiosRequestConfig): Promise<UpdateRoleMenusResult> {
  return evalCol.putRow<UpdateRoleMenusResult>(`/menus/${id}/eliminar`, undefined, req)
}

interface UseDeleteMenuOptions {
  mutationConfig?: MutationConfig<typeof deleteMenuCola>
}

export function useDeleteMenu({ mutationConfig }: UseDeleteMenuOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMenuCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.menus.all })
      // Borrar un menú también cambia lo que ve cada rol.
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.roleMenus.all })
      queryClient.invalidateQueries({ queryKey: navigationKeys.menu })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const deleteMenuCola = encolable({
  kind: "roles-menus.deleteMenu",
  entityKey: porId("roles-menus"),
  describe: () => ({ titulo: "Delete menu", detalle: "", ruta: "/app" }),
  invalidates: () => [roleMenuKeys.menus.all, roleMenuKeys.roleMenus.all, navigationKeys.menu],
  send: deleteMenu,
})
