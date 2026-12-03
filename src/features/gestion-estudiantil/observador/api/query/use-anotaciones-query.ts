import { useQuery } from "@tanstack/react-query"
import { igualA, registrarFiltrosLocales } from "@/lib/offline/derivar-lista"

import { evalCol } from "@/lib/eval-col-client"
import { toPageCount } from "@/lib/pagination"

import type { OrdenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import { observadorKeys } from "@/features/gestion-estudiantil/observador/api/query-keys"
import type {
  AnotacionRow,
  ObservadorFiltros,
  ObservadorQueryFilters,
} from "@/features/gestion-estudiantil/observador/api/types"

const id = (value: string) => (value ? Number(value) : null)

/** Normalizador exportado: el export usa el mismo objeto que la tabla. */
export function toObservadorFilters(search: string, filtros: ObservadorFiltros): ObservadorQueryFilters {
  return {
    SEARCH: search.trim() || null,
    FK_ESTABLECIMIENTO: id(filtros.establecimiento),
    FK_SEDE: id(filtros.sede),
    FK_JORNADA: id(filtros.jornada),
    FK_GRUPO: id(filtros.grupo),
    FK_PERIODO_EVALUACION: id(filtros.periodo),
    FK_TLV_TIPO: id(filtros.tipo),
    FK_TLV_SITUACION: id(filtros.situacion),
    FK_RESPONSABLE: id(filtros.responsable),
    FK_MATRICULA: null,
  }
}

export interface AnotacionesParams {
  filters: ObservadorQueryFilters
  pageIndex: number
  pageSize: number
  orden?: OrdenServidor
}

export const fetchAnotaciones = async (params: AnotacionesParams) => {
  const rows = await evalCol.postRows<AnotacionRow>("/gestion-estudiantil/observador/query", {
    FILTERS: params.filters,
    ...params.orden,
    PAGEINDEX: params.pageIndex,
    PAGESIZE: params.pageSize,
  })
  const totalCount = rows[0]?.total_count ?? 0
  return { rows, totalCount, pageCount: toPageCount(totalCount, params.pageSize) }
}

/** `POST /gestion-estudiantil/observador/query`: el alcance (sedes y Tipo II/III) lo aplica el backend. */
export function useAnotacionesQuery(params: AnotacionesParams) {
  return useQuery({
    queryKey: observadorKeys.lista(params),
    queryFn: () => fetchAnotaciones(params),
    placeholderData: (prev) => prev,
  })
}

export const fetchAnotacion = (anotacionId: number | undefined) =>
  evalCol.getRows<AnotacionRow>(`/gestion-estudiantil/observador/${anotacionId}`).then((r) => r[0])

/** `GET /gestion-estudiantil/observador/:ID`: el detalle, para Ver detalle y Modificar. */
export function useAnotacionQuery(anotacionId: number | undefined) {
  return useQuery({
    queryKey: observadorKeys.detalle(anotacionId ?? "none"),
    queryFn: () => fetchAnotacion(anotacionId),
    enabled: anotacionId != null,
  })
}

// Sin red: los filtros del Observador se aplican en el equipo sobre las anotaciones guardadas
// (mismas columnas que filtra `fn_observador_listar`). El establecimiento no: define qué se preparó.
registrarFiltrosLocales([...observadorKeys.all, "lista"], {
  FK_SEDE: igualA("fk_tsede"),
  FK_JORNADA: igualA("fk_tlv_jornada"),
  FK_GRUPO: igualA("fk_tgrupo"),
  FK_PERIODO_EVALUACION: igualA("fk_tperiodo_evaluacion"),
  FK_TLV_TIPO: igualA("fk_tlv_tipo"),
  FK_TLV_SITUACION: igualA("fk_tlv_situacion"),
  FK_RESPONSABLE: igualA("fk_tfuncionario"),
  FK_MATRICULA: igualA("fk_tmatricula"),
})
