import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPageCount } from "@/lib/pagination"

import type { OrdenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import {
  HISTORIA,
  type HistoriaDetalle,
  type HistoriaFiltros,
  type HistoriaResumen,
  type HistoriaRow,
} from "@/features/gestion-estudiantil/inclusion/historia/api/types"

export const historiaKeys = {
  all: ["historia-escolar"] as const,
  lista: (p: unknown) => ["historia-escolar", "lista", p] as const,
  resumen: (p: unknown) => ["historia-escolar", "resumen", p] as const,
  detalle: (id: number) => ["historia-escolar", "detalle", id] as const,
  custodios: (id: number) => ["historia-escolar", "custodios", id] as const,
  custodiosFiltro: () => ["historia-escolar", "custodios-filtro"] as const,
}

/** Responsables de custodia presentes en las historias del alcance (filtro del listado). */
export function useCustodiosFiltroQuery() {
  return useQuery({
    queryKey: historiaKeys.custodiosFiltro(),
    staleTime: 60_000,
    queryFn: () =>
      evalCol
        .getRows<{ fk_tfuncionario: number; nombre: string }>(`${HISTORIA}/opciones/custodia`)
        .then((r): Opcion[] => r.map((c) => ({ value: String(c.fk_tfuncionario), label: c.nombre }))),
  })
}

const id = (v: string) => (v ? Number(v) : null)

export function toHistoriaFilters(search: string, f: HistoriaFiltros) {
  return {
    SEARCH: search.trim() || null,
    FK_SEDE: id(f.sede),
    FK_JORNADA: id(f.jornada),
    FK_GRADO: id(f.grado),
    FK_CUSTODIA: id(f.custodia),
    CON_FALTANTES: f.faltantes === "" ? null : f.faltantes === "true",
  }
}

interface ListaParams {
  search: string
  filtros: HistoriaFiltros
  pageIndex: number
  pageSize: number
  orden?: OrdenServidor
}

export function useHistoriaListaQuery(p: ListaParams, enabled = true) {
  return useQuery({
    enabled,
    queryKey: historiaKeys.lista(p),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const rows = await evalCol.postRows<HistoriaRow>(`${HISTORIA}/query`, {
        FILTERS: toHistoriaFilters(p.search, p.filtros),
        ...p.orden,
        PAGEINDEX: p.pageIndex,
        PAGESIZE: p.pageSize,
      })
      const totalCount = rows[0]?.total_count ?? 0
      return { rows, totalCount, pageCount: toPageCount(totalCount, p.pageSize) }
    },
  })
}

/** Distingue «sin historias» (HIS.1b) de «sin resultados con filtros» (HIS.1c). */
export function useHistoriaResumenQuery(search: string, filtros: HistoriaFiltros, enabled = true) {
  return useQuery({
    enabled,
    queryKey: historiaKeys.resumen({ search, filtros }),
    queryFn: () => evalCol.postRows<HistoriaResumen>(`${HISTORIA}/resumen`, { FILTERS: toHistoriaFilters(search, filtros) }).then((r) => r[0] ?? null),
  })
}

export function useHistoriaQuery(historiaId: number) {
  return useQuery({
    queryKey: historiaKeys.detalle(historiaId),
    queryFn: () => evalCol.getRow<{ resultado: HistoriaDetalle }>(`${HISTORIA}/${historiaId}`).then((r) => r.resultado),
  })
}

/** Selector de HIS.3: profesionales de orientación de la sede y jornada del estudiante. */
export function useCustodiosQuery(historiaId: number) {
  return useQuery({
    queryKey: historiaKeys.custodios(historiaId),
    queryFn: () =>
      evalCol.getRows<{ id: number; nombre: string }>(`${HISTORIA}/${historiaId}/opciones/custodio`).then((r): Opcion[] => r.map((c) => ({ value: String(c.id), label: c.nombre }))),
  })
}
