import { keepPreviousData, useQuery } from "@tanstack/react-query"
import type { SortingState } from "@tanstack/react-table"

import { evalCol } from "@/lib/eval-col-client"
import { toPageCount } from "@/lib/pagination"

import { ingresosKeys } from "@/features/administration/ingresos/api/query-keys"
import type {
  IngresosFiltros,
  IngresosPagina,
  ResumenIngresos,
  UsuarioIngreso,
} from "@/features/administration/ingresos/api/types/ingreso"

const RUTA = "/registro-actividad/ingresos"
const BUSQUEDA_MINIMA = 3

export interface IngresosParams {
  filters: IngresosFiltros
  sorting: SortingState
  pageIndex: number
  pageSize: number
}

interface IngresoRow extends UsuarioIngreso {
  total_count: number | string
}

type ResumenRow = Record<Exclude<keyof ResumenIngresos, "roles">, number | string> & Pick<ResumenIngresos, "roles">

export const toIngresosFilters = (f: IngresosFiltros) => ({
  FK_ESTABLECIMIENTO: f.establecimiento ? Number(f.establecimiento) : undefined,
  ROL: f.rol || undefined,
  ESTADO: f.estado || undefined,
  BUSQUEDA: f.q.trim().length >= BUSQUEDA_MINIMA ? f.q.trim() : undefined,
})

/** Las tarjetas cuentan todos los estados: con el filtro de estado puesto no podrían llevar a otro. */
const toResumenFilters = (f: IngresosFiltros) => ({ ...toIngresosFilters(f), ESTADO: undefined })

async function fetchIngresos({ filters, sorting, pageIndex, pageSize }: IngresosParams): Promise<IngresosPagina> {
  const rows = await evalCol.postRows<IngresoRow>(`${RUTA}/query`, {
    filters: toIngresosFilters(filters),
    sorting: sorting[0] && { id: sorting[0].id, desc: sorting[0].desc },
    pageIndex,
    pageSize,
  })
  const totalCount = Number(rows[0]?.total_count ?? 0)
  return { rows, totalCount, pageCount: toPageCount(totalCount, pageSize) }
}

async function fetchResumen(filters: ReturnType<typeof toResumenFilters>): Promise<ResumenIngresos> {
  const [fila] = await evalCol.postRows<ResumenRow>(`${RUTA}/resumen/query`, { filters })
  return {
    total: Number(fila?.total ?? 0),
    ingresaron: Number(fila?.ingresaron ?? 0),
    ausentes: Number(fila?.ausentes ?? 0),
    nunca: Number(fila?.nunca ?? 0),
    sinRegistro: Number(fila?.sinRegistro ?? 0),
    roles: fila?.roles ?? [],
  }
}

/** Quién ha ingresado y quién no, entre los usuarios a cargo de quien consulta. */
export function useIngresosQuery(params: IngresosParams) {
  return useQuery({
    queryKey: ingresosKeys.lista(params),
    queryFn: () => fetchIngresos(params),
    placeholderData: keepPreviousData,
  })
}

export function useResumenIngresosQuery(filters: IngresosFiltros) {
  const consulta = toResumenFilters(filters)
  return useQuery({
    queryKey: ingresosKeys.resumen(consulta),
    queryFn: () => fetchResumen(consulta),
    placeholderData: keepPreviousData,
  })
}
