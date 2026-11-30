import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { EstadoVinculo } from "@/features/establishment/institution/api/schema"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"
import type {
  PersonaVinculo,
  VinculoDetalle,
  VinculoParticipacion,
  VinculosParams,
  VinculosParticipacion,
} from "@/features/establishment/institution/api/types/vinculo"

/** sso V576: la pestaña Vínculos de participación (informe, 2.4). Solo backend real. */
export const VINCULOS_BASE = "/vinculos-participacion"

/** Lista de Valores del tipo de vínculo (sso V571.1): Exalumno y Persona externa. */
export const LISTA_TIPOS_VINCULO = "TIPO_VINCULO_PARTICIPACION"

interface VinculoRow {
  pk_tvinculo_participacion: number
  fk_testablecimiento: number
  fk_tusuario: number
  persona: string | null
  tipo_documento: string | null
  documento: string | null
  fk_tlv_tipo_vinculo: number
  tipo_vinculo: string | null
  condicion: string
  alcance: string
  estado: EstadoVinculo
  revisor: string | null
  revisado_at: string | null
  soportes: number | null
  total_count: number | string
}

const toVinculo = (row: VinculoRow): VinculoParticipacion => ({
  id: row.pk_tvinculo_participacion,
  establecimientoId: row.fk_testablecimiento,
  personaId: row.fk_tusuario,
  persona: row.persona ?? "",
  tipoDocumento: row.tipo_documento,
  documento: row.documento,
  tipoId: row.fk_tlv_tipo_vinculo,
  tipo: row.tipo_vinculo ?? "",
  condicion: row.condicion,
  alcance: row.alcance,
  estado: row.estado,
  revisor: row.revisor,
  revisadoAt: row.revisado_at,
  soportes: row.soportes ?? 0,
})

/** Filtros con los nombres del backend. Exportado: el reporte usa los mismos que la tabla. */
export function toVinculosFilters(params: Omit<VinculosParams, "pageIndex" | "pageSize">) {
  return {
    FK_ESTABLECIMIENTO: params.establecimientoId ?? null,
    SEARCH: params.search || null,
    FK_TLV_TIPO: params.tipoId ?? null,
    ESTADO: params.estado ?? null,
  }
}

async function fetchVinculos(params: VinculosParams): Promise<VinculosParticipacion> {
  const rows = await evalCol.postRows<VinculoRow>(`${VINCULOS_BASE}/consulta`, {
    FILTERS: toVinculosFilters(params),
    SORTING: { ID: params.sortBy ?? null, DESC: params.sortDesc ?? false },
    PAGEINDEX: params.pageIndex,
    PAGESIZE: params.pageSize,
  })
  return toPaginated(rows, { pageSize: params.pageSize, map: toVinculo })
}

/** `enabled` en false mientras el Superadministrador no elige establecimiento (el backend lo exige). */
export function useVinculosQuery(params: VinculosParams, enabled = true) {
  return useQuery({
    queryKey: establishmentKeys.vinculos.lista(params),
    queryFn: () => fetchVinculos(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

async function fetchVinculo(id: number) {
  const row = await evalCol.getRow<{ datos: VinculoDetalle | null }>(`${VINCULOS_BASE}/${id}`)
  return row.datos
}

export function useVinculoQuery(id: number | undefined) {
  return useQuery({
    queryKey: establishmentKeys.vinculos.detalle(id ?? "none"),
    queryFn: () => fetchVinculo(id as number),
    enabled: Boolean(id),
  })
}

interface PersonaParams {
  /** Sin él, el backend usa el único establecimiento que gestiona quien registra. */
  establecimientoId: number | undefined
  tipoDocumento: number
  documento: string
}

async function fetchPersona({ establecimientoId, tipoDocumento, documento }: PersonaParams) {
  const query = new URLSearchParams({
    tipoDocumento: String(tipoDocumento),
    identificacion: documento.trim(),
  })
  if (establecimientoId != null) query.set("establecimiento", String(establecimientoId))
  const row = await evalCol.getRow<{ datos: PersonaVinculo | null }>(
    `${VINCULOS_BASE}/personas/por-documento?${query}`,
  )
  return row.datos
}

/**
 * La persona con ese tipo y número de documento, si ya existe en la plataforma (se reutiliza y se evitan
 * duplicados). Busca con 3 caracteres o más.
 */
export function usePersonaVinculoQuery(params: PersonaParams) {
  const documento = params.documento.trim()
  return useQuery({
    queryKey: establishmentKeys.vinculos.persona({ ...params, documento }),
    queryFn: () => fetchPersona({ ...params, documento }),
    enabled: Boolean(params.tipoDocumento && documento.length >= 3),
    staleTime: 30_000,
  })
}

export interface TipoVinculo {
  value: number
  label: string
  /** EXALUMNO o PERSONA_EXTERNA. */
  valor: string
}

/** Tipos de vínculo habilitados, en el orden de la lista. */
export function useTiposVinculoQuery() {
  return useQuery({
    ...selectCategoryQueryOptions(LISTA_TIPOS_VINCULO),
    select: (rows): TipoVinculo[] =>
      rows.map((r) => ({ value: r.pk_lista_valor, label: r.nombre, valor: r.valor })),
  })
}
