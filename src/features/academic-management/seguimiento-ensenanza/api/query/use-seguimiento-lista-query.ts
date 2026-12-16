import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPageCount } from "@/lib/pagination"

import { queryString } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { mapSeguimientoRow } from "@/features/academic-management/seguimiento-ensenanza/api/mappers"
import { seguimientoKeys } from "@/features/academic-management/seguimiento-ensenanza/api/query-keys"
import type {
  SeguimientoFiltros,
  SeguimientoLista,
  SeguimientoRowDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

export const RUTA_SEGUIMIENTO = "/seguimiento-ensenanza"

export interface SeguimientoListaParams {
  filtros: SeguimientoFiltros
  pageIndex: number
  pageSize: number
}

/** Los mismos nombres del GET, que el reporte repite bajo `BODY.FILTERS`. */
export function toFiltrosBackend(f: SeguimientoFiltros) {
  return {
    SEARCH: f.search.trim() || undefined,
    SEDE: f.sede || undefined,
    JORNADA: f.jornada || undefined,
    GRUPO: f.grupo || undefined,
    ASIGNATURA: f.asignatura || undefined,
    PERIODO: f.periodo || undefined,
    FECHA_DESDE: f.desde || undefined,
    FECHA_HASTA: f.hasta || undefined,
  }
}

export async function fetchSeguimiento({ filtros, pageIndex, pageSize }: SeguimientoListaParams): Promise<SeguimientoLista> {
  const dtos = await evalCol.getRows<SeguimientoRowDto>(
    `${RUTA_SEGUIMIENTO}${queryString({ ...toFiltrosBackend(filtros), LIMIT: pageSize, OFFSET: pageIndex * pageSize })}`,
  )
  const totalCount = Number(dtos[0]?.total_count ?? 0)
  return { rows: dtos.map(mapSeguimientoRow), totalCount, pageCount: toPageCount(totalCount, pageSize) }
}

/** `GET /seguimiento-ensenanza` (V843): el alcance por sede y jornada lo aplica el backend. */
export function useSeguimientoQuery(params: SeguimientoListaParams) {
  return useQuery({
    queryKey: seguimientoKeys.lista(params),
    queryFn: () => fetchSeguimiento(params),
    placeholderData: (prev) => prev,
  })
}
