import { useAuth } from "@/features/auth/hooks/use-auth"
import { esUsuarioTerritorial } from "@/features/comunicaciones/territorial/lib/rol-territorial"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/**
 * Reservas, Inscripciones y Configuración (Sección 7): opera quien edita en el establecimiento. Los roles
 * territoriales solo consultan; actúan desde Entidad territorial y con Solicitar traslado (3.2.1).
 */
export function useOperaInscripcion() {
  const { puedeEditar, isLoading } = useMenuPermission("INSCRIPCIONES")
  const territorial = esUsuarioTerritorial(useAuth().user?.roles)
  return { opera: puedeEditar && !territorial, territorial, isLoading }
}
