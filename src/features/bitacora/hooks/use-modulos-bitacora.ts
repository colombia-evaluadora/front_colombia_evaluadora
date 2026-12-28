import { useMenuPermissionsQuery } from "@/features/navigation/api/query/use-menu-permissions-query"
import {
  BITACORA_DOCUMENTOS_MENU,
  BITACORA_MODULO_IDS,
  BITACORA_MODULO_MENU,
} from "@/features/bitacora/api/types/bitacora"

/** Módulos de la Bitácora que ve el rol (Regla 17): cada uno tiene su permiso, aunque no salga en el menú lateral. */
export function useModulosBitacora() {
  const { data = [], isLoading } = useMenuPermissionsQuery()
  const conAcceso = new Set(data.filter((p) => p.puede_ver).map((p) => p.codigo))
  return {
    modulos: BITACORA_MODULO_IDS.filter((m) => conAcceso.has(BITACORA_MODULO_MENU[m])),
    verDocumentos: conAcceso.has(BITACORA_DOCUMENTOS_MENU),
    isLoading,
  }
}
