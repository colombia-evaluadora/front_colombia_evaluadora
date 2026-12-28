import { useLicenciaDeFondoQuery } from "@/features/administration/licencia/api/query/use-licencia-query"
import { avisosLicencia } from "@/features/administration/licencia/lib/licencia"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/** Avisos vigentes de la licencia para Inicio; vacío para quien no la consulta o si la instalación no la exige. */
export function useAvisosLicencia() {
  const { puedeVer, puedeCrear } = useMenuPermission("LICENCIA")
  const { data } = useLicenciaDeFondoQuery(puedeVer)
  return puedeVer && data ? avisosLicencia(data, puedeCrear) : []
}
