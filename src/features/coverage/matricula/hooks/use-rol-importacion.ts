import { useUser } from "@/lib/auth"

import { useMatriculaCapacidades } from "@/features/coverage/matricula/api/query/use-matricula-capacidades"

/**
 * Quién importa (C.1.IMP.1): el Administrador y el Gestor administrativo del establecimiento
 * (Cambiar de grado es solo de ellos) y el Administrador territorial, que además carga el SIMAT.
 */
export function useRolImportacion() {
  const { data: user } = useUser()
  const { cambiarGrado } = useMatriculaCapacidades()
  const esAdminTerritorial = (user?.roles ?? []).some((r) => r.trim().toUpperCase() === "CEVAL-ADM_TER")
  return { esAdminTerritorial, puedeImportar: esAdminTerritorial || cambiarGrado }
}
