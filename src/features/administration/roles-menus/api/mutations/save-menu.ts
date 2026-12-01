import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { MenuNode } from "@/features/administration/roles-menus/api/types/role-menu"
import { roleMenuKeys } from "@/features/administration/roles-menus/api/query-keys"
import { navigationKeys } from "@/features/navigation/api/query-keys"

export interface MenuFormValues {
  name: string
  path: string
  icon: string
  /** `null` = menú principal (grupo raíz). */
  idParent: number | null
  visible?: boolean
  planId?: number | null
}

interface SaveMenuInput extends MenuFormValues {
  /** Sin id se crea; con id se edita. */
  id?: number
}

function saveMenu({ id, ...values }: SaveMenuInput, req?: AxiosRequestConfig): Promise<MenuNode> {
  return id == null
    ? evalCol.postRow<MenuNode>("/menus", values, req)
    : evalCol.patchRow<MenuNode>(`/menus/${id}`, values, req)
}

interface UseSaveMenuOptions {
  mutationConfig?: MutationConfig<typeof saveMenuCola>
}

export function useSaveMenu({ mutationConfig }: UseSaveMenuOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveMenuCola,
    ...mutationConfig,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: roleMenuKeys.menus.all })
      queryClient.invalidateQueries({ queryKey: navigationKeys.menu })
      mutationConfig?.onSuccess?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const saveMenuCola = encolable({
  kind: "roles-menus.saveMenu",
  entityKey: porId("roles-menus"),
  describe: () => ({ titulo: "Save menu", detalle: "", ruta: "/app" }),
  invalidates: () => [roleMenuKeys.menus.all, navigationKeys.menu],
  send: saveMenu,
})
