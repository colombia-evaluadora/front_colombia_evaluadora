import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { mapOpciones } from "@/features/academic-management/seguimiento-ensenanza/api/mappers"
import { seguimientoKeys } from "@/features/academic-management/seguimiento-ensenanza/api/query-keys"
import { RUTA_SEGUIMIENTO } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-lista-query"
import type { OpcionDto } from "@/features/academic-management/seguimiento-ensenanza/api/types"

/** `GET /seguimiento-ensenanza/opciones`: sedes, jornadas, grupos, áreas y períodos del alcance del usuario. */
export function useSeguimientoOpcionesQuery() {
  return useQuery({
    queryKey: seguimientoKeys.opciones(),
    queryFn: () => evalCol.getRows<OpcionDto>(`${RUTA_SEGUIMIENTO}/opciones`).then(mapOpciones),
  })
}
