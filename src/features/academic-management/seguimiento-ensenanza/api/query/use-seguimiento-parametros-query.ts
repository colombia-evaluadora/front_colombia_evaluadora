import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { mapParametros } from "@/features/academic-management/seguimiento-ensenanza/api/mappers"
import { seguimientoKeys } from "@/features/academic-management/seguimiento-ensenanza/api/query-keys"
import { RUTA_SEGUIMIENTO } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-lista-query"
import type { SeguimientoParametrosDto } from "@/features/academic-management/seguimiento-ensenanza/api/types"

export const RUTA_PARAMETROS = `${RUTA_SEGUIMIENTO}/parametros`

/** `GET /seguimiento-ensenanza/parametros`: el establecimiento lo resuelve el backend por el usuario. */
export function useSeguimientoParametrosQuery(enabled = true) {
  return useQuery({
    queryKey: seguimientoKeys.parametros(),
    queryFn: () => evalCol.getRow<SeguimientoParametrosDto>(RUTA_PARAMETROS).then(mapParametros),
    enabled,
    retry: false,
  })
}
