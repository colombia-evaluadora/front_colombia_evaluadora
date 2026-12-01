import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { MenuOrderItem } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"
import { navigationKeys } from "@/features/navigation/api/query-keys"

/**
 * Guarda el `menuOrder` de los menús que cambiaron de lugar. Va en una sola
 * llamada —y no un PATCH por menú— porque mover uno corre a todos sus
 * hermanos: si se mandaran de a uno, el menú quedaría con un orden a medio
 * aplicar ante cualquier error en el medio.
 */
function reorderMenus(items: MenuOrderItem[], req?: AxiosRequestConfig): Promise<void> {
  return evalCol.put("/menus/order", { items }, req)
}

interface UseReorderMenusOptions {
  mutationConfig?: MutationConfig<typeof reorderMenusCola>
}

export function useReorderMenus({ mutationConfig }: UseReorderMenusOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reorderMenusCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.menus.all })
      // El orden es el mismo que pinta el menú lateral.
      queryClient.invalidateQueries({ queryKey: navigationKeys.menu })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const reorderMenusCola = encolable({
  kind: "roles-menus.reorderMenus",
  entityKey: porId("roles-menus"),
  describe: () => ({ titulo: "Reorder menus", detalle: "", ruta: "/app" }),
  invalidates: () => [roleMenuKeys.menus.all, navigationKeys.menu],
  send: reorderMenus,
})
