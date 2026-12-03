import { useUser } from "@/lib/auth"

import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/**
 * Menú de permisos de cada pestaña (SSO V571.4): no navega, solo dice qué puede hacer el rol. Se concede en
 * Configuración de roles y menús; de base, al Administrador y al Gestor administrativo del establecimiento.
 */
export const MENU_PESTANA = {
  orientaciones: "ORIENTACIONES_RECIBIDAS",
  vinculos: "VINCULOS_PARTICIPACION",
  herramientas: "HERRAMIENTAS_EXTERNAS",
} as const

export type PestanaConMenu = keyof typeof MENU_PESTANA

export interface AccesoPestana {
  /** Ve la pestaña (Ver en su menú). */
  visible: boolean
  /**
   * Sin establecimientos propios: consulta eligiendo uno. Es alcance, no permiso; lo que puede hacer sale
   * del menú como para cualquier rol.
   */
  esSuperAdmin: boolean
  puedeCrear: boolean
  puedeEditar: boolean
  puedeEliminar: boolean
}

/**
 * Qué puede hacer el usuario en una pestaña de Establecimientos: lo que su rol tiene en el menú de la pestaña
 * (`useMenuPermission`), no una lista de roles. Todo denegado mientras carga. El backend lo vuelve a exigir.
 */
export function useAccesoPestana(pestana: PestanaConMenu): AccesoPestana {
  const { data: user } = useUser()
  const { puedeVer, puedeCrear, puedeEditar, puedeEliminar } = useMenuPermission(MENU_PESTANA[pestana], {
    onlineOnlyWrites: true,
  })
  return { visible: puedeVer, esSuperAdmin: user?.isSuperAdmin === true, puedeCrear, puedeEditar, puedeEliminar }
}
