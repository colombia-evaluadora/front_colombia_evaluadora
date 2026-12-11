import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/** Capacidades del menú; los `puede_*` por fila y por cuestionario los manda el backend. */
export function useCuestionarioPermiso() {
  return useMenuPermission("CUESTIONARIO_EN_LINEA", { onlineOnlyWrites: true })
}
