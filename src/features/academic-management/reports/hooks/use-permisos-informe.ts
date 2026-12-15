import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useAlcanceInforme } from "@/features/academic-management/reports/hooks/use-alcance-informe"
import type { FiltrosInforme } from "@/features/academic-management/reports/components/informe-filtros"

/** Permisos de Informes sobre el grupo activo. */
export function usePermisosInforme(grupoActivo: { puedeObservar?: boolean } | undefined, filtros: FiltrosInforme) {
  const { soloSusGrupos, puedeVerInformes } = useAlcanceInforme(filtros)
  const { puedeEditar } = useMenuPermission("INFORMES")
  // Docente / director de grupo no consolidan: es de coordinación, aunque el menú les dé EDITAR.
  const puedeEscribir = puedeEditar && !soloSusGrupos
  // Las observaciones sí las registra el director de grupo en sus grupos de referente Formativo; la base lo decide por grupo.
  const puedeObservar = puedeEditar && (grupoActivo?.puedeObservar ?? false)
  return { soloSusGrupos, puedeVerInformes, puedeEscribir, puedeObservar }
}
