import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { apiPath } from "@/lib/api-routes"
import { env } from "@/config/env"
import { unwrapRows } from "@/lib/response-envelope"

import type { CurricularStatement } from "@/features/academic-management/curricular-references/api/types/statement"
import { catalogoMeta } from "@/lib/offline/query-meta"

interface StatementsResponse {
  rows: CurricularStatement[]
}

interface StatementRow {
  pk_referente_enunciado: number
  texto: string
  estado: "A" | "I"
  active: boolean
  fk_referente_curricular_area: number | null
  fk_tlv_grado: number | null
  grado?: string | null
  total_evidencias: number
  usos_unidades: number
  puede_eliminar: boolean
  numero?: number
}

function toStatement(row: StatementRow, curricularReferenceId: number): CurricularStatement {
  return {
    id: row.pk_referente_enunciado,
    curricularReferenceId,
    areaId: row.fk_referente_curricular_area,
    gradeId: row.fk_tlv_grado ?? null,
    gradeName: row.grado ?? null,
    text: row.texto,
    active: row.estado === "A",
    number: row.numero == null ? undefined : Number(row.numero),
    evidenceCount: Number(row.total_evidencias ?? 0),
    usosUnidades: Number(row.usos_unidades ?? 0),
    canDelete: row.puede_eliminar === true,
  }
}

export interface StatementsFilters {
  areaId: number | null
  gradeId: number | null
  search: string
}

export async function fetchStatements(
  curricularReferenceId: number,
  { areaId, gradeId, search }: StatementsFilters,
): Promise<CurricularStatement[]> {
  const url = apiPath(
    `/academic-management/curricular-references/${curricularReferenceId}/statements`,
    `/referentes-curriculares/${curricularReferenceId}/enunciados`,
  )

  if (env.ENABLE_API_MOCKING) {
    const response = await api.get<StatementsResponse>(url, { params: { areaId } })
    return response.rows
  }

  const raw = await api.get<StatementRow[] | { rows: StatementRow[] }>(url, {
    params: {
      INCLUIR_INACTIVOS: true,
      ...(areaId != null ? { AREA: areaId } : {}),
      ...(gradeId != null ? { GRADO: gradeId } : {}),
      ...(search ? { SEARCH: search } : {}),
    },
  })
  return unwrapRows(raw).map((row) => toStatement(row, curricularReferenceId))
}

export const curricularStatementsQueryKey = (curricularReferenceId: number, filters?: StatementsFilters) =>
  filters
    ? ["curricular-statements", curricularReferenceId, filters.areaId, filters.gradeId, filters.search]
    : ["curricular-statements", curricularReferenceId]

/** `enabled` en falso mientras falte el grado o el área que el selector exige. */
export function useCurricularStatementsQuery(
  curricularReferenceId: number,
  filters: StatementsFilters,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    meta: catalogoMeta(),
    queryKey: curricularStatementsQueryKey(curricularReferenceId, filters),
    queryFn: () => fetchStatements(curricularReferenceId, filters),
    enabled: options.enabled ?? true,
    placeholderData: (previous) => previous,
  })
}
