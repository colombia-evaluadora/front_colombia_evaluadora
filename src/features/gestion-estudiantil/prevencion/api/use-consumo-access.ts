import { useCapacidadesGe } from "@/features/gestion-estudiantil/commons/api/use-capacidades-ge"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/**
 * Reportar posible consumo y ver Mis reportes de consumo. Los decide el backend: el menú oculto
 * CONSUMO_MIS_REPORTES (VER = Mis reportes, CREAR = Reportar) y, para el Responsable de enseñanza y orientación,
 * la capacidad de reportar (mismo origen que salud mental). El gate del POST vuelve a validar el alcance de cada
 * estudiante. Mientras cargan, todo queda deshabilitado.
 */
export function useConsumoAccess(establecimientoId?: number | null) {
  const menu = useMenuPermission("CONSUMO_MIS_REPORTES")
  const { data: cap } = useCapacidadesGe(establecimientoId)
  return {
    puedeVerMisReportes: menu.puedeVer,
    puedeReportar: menu.puedeCrear || Boolean(cap?.observador_puede_reportar_salud_mental),
  }
}
