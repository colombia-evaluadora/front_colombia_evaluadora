import { useUser } from "@/lib/auth"

import { ROLES_GESTION_ESTABLECIMIENTO } from "@/features/establishment/institution/utils/orientaciones"

export interface AccesoGestion {
  /** Ve las pestañas Orientaciones y Vínculos de participación. */
  visible: boolean
  /** Consulta eligiendo el establecimiento; no guarda. */
  esSuperAdmin: boolean
  /** Administrador o Gestor administrativo del establecimiento: responde orientaciones y gestiona vínculos. */
  puedeGuardar: boolean
}

/**
 * Quién ve las pestañas Orientaciones (informe, 2.3) y Vínculos de participación (2.4): el Administrador y
 * el Gestor administrativo del establecimiento, que además guardan, y el Superadministrador, que solo
 * consulta eligiendo el establecimiento. Los roles territoriales gestionan las orientaciones en Entidad
 * territorial y aquí no ven las pestañas. El backend lo vuelve a exigir.
 */
export function useAccesoGestion(): AccesoGestion {
  const { data: user } = useUser()
  const roles = user?.roles ?? []
  const puedeGuardar = ROLES_GESTION_ESTABLECIMIENTO.some((rol) => roles.includes(rol))
  const esSuperAdmin = user?.isSuperAdmin === true
  return { visible: puedeGuardar || esSuperAdmin, esSuperAdmin, puedeGuardar }
}
