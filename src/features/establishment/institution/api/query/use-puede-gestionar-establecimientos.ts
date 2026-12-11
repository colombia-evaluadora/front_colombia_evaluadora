import { useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { evalCol } from "@/lib/eval-col-client"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"

interface PermisoGestionRow {
  puede_gestionar: boolean
}

/** Con mocks no hay niveles: decide solo la acción del menú. */
export async function fetchPuedeGestionarEstablecimientos(): Promise<boolean> {
  if (env.ENABLE_API_MOCKING) return true
  const rows = await evalCol.getRows<PermisoGestionRow>("/establecimientos/permisos/gestion")
  return rows[0]?.puede_gestionar === true
}

/** Crear el EE, cambiar su rector o secretaria (Guardar) o darlo de baja (Eliminar). */
export type AccionGestion = "crear" | "editar" | "eliminar"

/**
 * Como `fn_est_assert_gestion` (V574): la acción en el menú ESTABLECIMIENTO y nivel territorial o
 * Superadministrador (Regla 1); un rector edita su EE aunque tenga Guardar. `false` mientras carga.
 */
export function usePuedeGestionarEstablecimientosQuery(accion: AccionGestion = "editar") {
  const permiso = useMenuPermission("ESTABLECIMIENTO")
  const tieneAccion = { crear: permiso.puedeCrear, editar: permiso.puedeEditar, eliminar: permiso.puedeEliminar }[accion]
  const query = useQuery({
    queryKey: establishmentKeys.permisoGestion(),
    queryFn: fetchPuedeGestionarEstablecimientos,
    enabled: tieneAccion,
    // Depende de los roles del usuario, que no cambian sin volver a iniciar sesión.
    staleTime: Infinity,
  })

  return {
    data: tieneAccion && query.data === true,
    isLoading: permiso.isLoading || (tieneAccion && query.isLoading),
  }
}
