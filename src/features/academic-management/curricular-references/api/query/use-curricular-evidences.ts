import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { apiPath } from "@/lib/api-routes"
import { env } from "@/config/env"
import { toPaginated } from "@/lib/pagination"
import { unwrapRows, type PaginatedResult } from "@/lib/response-envelope"

import type { CurricularEvidence } from "@/features/academic-management/curricular-references/api/types/statement"
import { catalogoMeta } from "@/lib/offline/query-meta"

interface EvidencesResponse {
  rows: CurricularEvidence[]
}

interface EvidenceRow {
  numero: number
  pk_referente_enunciado: number
  texto: string
  estado: "A" | "I"
  active: boolean
  usos_actividades: number
  puede_eliminar: boolean
  total_count: number
}

export type EvidenceSortKey = "numero" | "texto" | "estado"

export interface EvidencesParams {
  statementId: number
  search: string
  sort: { key: EvidenceSortKey; desc: boolean }
  pageIndex: number
  pageSize: number
}

function toEvidence(row: EvidenceRow, statementId: number): CurricularEvidence {
  return {
    id: row.pk_referente_enunciado,
    statementId,
    number: Number(row.numero),
    text: row.texto,
    active: row.estado === "A",
    usosActividades: Number(row.usos_actividades ?? 0),
    canDelete: row.puede_eliminar === true,
  }
}

/** Paginado y filtrado en el servidor (`total_count` en cada fila). */
export async function fetchEvidences(params: EvidencesParams): Promise<PaginatedResult<CurricularEvidence>> {
  const url = apiPath(
    `/academic-management/curricular-statements/${params.statementId}/evidences`,
    `/referentes-curriculares/enunciados/${params.statementId}/evidencias`,
  )

  if (env.ENABLE_API_MOCKING) {
    const response = await api.get<EvidencesResponse>(url)
    return { rows: response.rows, pageCount: 1, totalCount: response.rows.length }
  }

  const raw = await api.get<EvidenceRow[] | { rows: EvidenceRow[] }>(url, {
    params: {
      INCLUIR_INACTIVOS: true,
      PAGEINDEX: params.pageIndex,
      PAGESIZE: params.pageSize,
      SORT: params.sort.key,
      DESC: params.sort.desc,
      ...(params.search ? { SEARCH: params.search } : {}),
    },
  })
  return toPaginated(unwrapRows(raw), {
    pageSize: params.pageSize,
    map: (row) => toEvidence(row, params.statementId),
  })
}

export const curricularEvidencesQueryKey = (statementId?: number, params?: Omit<EvidencesParams, "statementId">) =>
  statementId == null ? ["curricular-evidences"] : ["curricular-evidences", statementId, params]

export function useCurricularEvidencesQuery(params: Omit<EvidencesParams, "statementId"> & { statementId: number | null }) {
  const { statementId, ...rest } = params
  return useQuery({
    meta: catalogoMeta(),
    queryKey: curricularEvidencesQueryKey(statementId ?? -1, rest),
    queryFn: () => fetchEvidences({ statementId: statementId as number, ...rest }),
    enabled: statementId != null,
    placeholderData: (previous) => previous,
  })
}

/** Estado inicial de la tabla de Nivel 2: el que abre la pestaña (y el que precarga el modo sin red). */
export const DEFAULT_EVIDENCES_STATE: Omit<EvidencesParams, "statementId"> = {
  search: "",
  sort: { key: "numero", desc: false },
  pageIndex: 0,
  pageSize: 10,
}
