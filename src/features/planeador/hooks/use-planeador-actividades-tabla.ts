import { useActividadesMiasQuery } from "@/features/planeador/api/query/use-actividades-mias-query"
import type { ActividadTabPair } from "@/features/planeador/api/query/use-actividades-tabs-query"

interface Params {
  /** Pares del nivel elegido (`undefined` = sin pestañas). */
  pares: ActividadTabPair[] | undefined
  buscar: string | undefined
  estadosQuery: string | undefined
  instrumento: number | undefined
  pageIndex: number
  pageSize: number
}

/** Listado de la pestaña Actividades/Experiencias: paginado en el servidor, sin acotar por día. */
export function usePlaneadorActividadesTabla({ pares, buscar, estadosQuery, instrumento, pageIndex, pageSize }: Params) {
  const consulta = useActividadesMiasQuery({
    search: buscar,
    estados: estadosQuery,
    instrumento,
    size: pageSize,
    offset: pageIndex * pageSize,
    gradoAsignaturaPares: pares,
  })
  return {
    actividades: consulta.data?.rows ?? [],
    totalCount: consulta.data?.totalCount ?? 0,
    isPending: consulta.isPending,
    isError: consulta.isError,
    error: consulta.error,
    refetch: consulta.refetch,
    actualizadoEn: consulta.dataUpdatedAt,
  }
}
