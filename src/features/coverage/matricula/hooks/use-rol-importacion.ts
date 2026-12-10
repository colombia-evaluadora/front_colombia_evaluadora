import { useMatriculaCapacidades } from "@/features/coverage/matricula/api/query/use-matricula-capacidades"
import { useContextoTerritorialQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"

/**
 * Quién importa (C.1.IMP.1): el Administrador y el Gestor administrativo del establecimiento
 * (Cambiar de grado es solo de ellos) y el Administrador territorial, que además carga el SIMAT.
 * El rol territorial lo resuelve el back (`/entidad-territorial/contexto`), no el claim del token.
 */
export function useRolImportacion() {
  const { cambiarGrado } = useMatriculaCapacidades()
  const { data: contexto } = useContextoTerritorialQuery()
  const esAdminTerritorial = contexto?.rol === "Administrador territorial"
  return { esAdminTerritorial, puedeImportar: esAdminTerritorial || cambiarGrado }
}
