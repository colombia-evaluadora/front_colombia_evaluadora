import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { apiPath } from "@/lib/api-routes"
import { env } from "@/config/env"
import { unwrapRow, type RowsEnvelope } from "@/lib/response-envelope"

import { fetchCurricularReferenceAreas } from "@/features/academic-management/curricular-references/api/query/use-curricular-reference-areas"
import type { CurricularReference } from "@/features/academic-management/curricular-references/api/types/curricular-reference"
import { curricularReferenceKeys } from "@/features/academic-management/curricular-references/api/query-keys"
import { catalogoMeta } from "@/lib/offline/query-meta"

interface CurricularReferenceResponse {
  status: "ok" | "error"
  message?: string
  curricularReference?: CurricularReference
}

interface NivelRow {
  id: number
  codigo: string
  nombre: string
}

interface CurricularReferenceRow {
  pk_referente_curricular: number
  nombre: string
  descripcion: string | null
  niveles: NivelRow[] | string | null
  grados_vinculados: NivelRow[] | string | null
  fk_tlv_enfoque_pedagogico: number | null
  enfoque_pedagogico: string | null
  fk_tlv_tipo_evaluacion: number | null
  tipo_evaluacion: string | null
  rotulo_area: string | null
  nivel_1_etiqueta: string
  nivel_2_etiqueta: string
  instrumento: string
  instrumento_info_adicional: string | null
  rotulo_ejecucion: string
  normatividad: string | null
  anio_vigencia_desde: number
  anio_vigencia_hasta: number | null
  estado: "A" | "I"
  active: boolean
  unidades_en_uso?: number | null
  actividades_en_uso?: number | null
  // El detalle de hoy no las devuelve (sí el listado): se muestran si el backend las agrega.
  modificado_por?: string | null
  modificado_en?: string | null
}

function parseNiveles(niveles: CurricularReferenceRow["niveles"]): NivelRow[] {
  if (!niveles) return []
  const parsed = typeof niveles === "string" ? JSON.parse(niveles) : niveles
  return Array.isArray(parsed) ? parsed : []
}

function toCurricularReference(row: CurricularReferenceRow, areas: CurricularReference["areas"]): CurricularReference {
  return {
    id: row.pk_referente_curricular,
    name: row.nombre,
    educationLevels: parseNiveles(row.niveles).map((nivel) => ({
      id: nivel.id,
      code: nivel.codigo,
      name: nivel.nombre,
    })),
    description: row.descripcion ?? "",
    level1: row.nivel_1_etiqueta,
    level2: row.nivel_2_etiqueta,
    pedagogicalApproach:
      row.fk_tlv_enfoque_pedagogico != null
        ? { id: row.fk_tlv_enfoque_pedagogico, code: "", name: row.enfoque_pedagogico ?? "" }
        : null,
    evaluationType:
      row.fk_tlv_tipo_evaluacion != null
        ? { id: row.fk_tlv_tipo_evaluacion, code: "", name: row.tipo_evaluacion ?? "" }
        : null,
    areaLabel: row.rotulo_area ?? "",
    areas,
    instrument: row.instrumento,
    instrumentDescription: row.instrumento_info_adicional ?? "",
    executionLabel: row.rotulo_ejecucion ?? "",
    regulation: row.normatividad ?? "",
    active: row.estado === "A",
    createdYear: row.anio_vigencia_desde,
    deactivatedYear: row.anio_vigencia_hasta,
    gradosVinculados: parseNiveles(row.grados_vinculados).map((grado) => ({
      id: grado.id,
      code: grado.codigo,
      name: grado.nombre,
    })),
    totalGradosVinculados: parseNiveles(row.grados_vinculados).length,
    unitsInUse: Number(row.unidades_en_uso ?? 0),
    activitiesInUse: Number(row.actividades_en_uso ?? 0),
    lastModifiedBy: row.modificado_por ?? null,
    lastModifiedAt: row.modificado_en ?? null,
  }
}

export async function fetchCurricularReference(id: number): Promise<CurricularReference> {
  const url = apiPath(`/academic-management/curricular-references/${id}`, `/referentes-curriculares/${id}`)

  if (env.ENABLE_API_MOCKING) {
    const response = await api.get<CurricularReferenceResponse>(url)
    if (response.status === "error" || !response.curricularReference) {
      throw new Error(response.message ?? "Referente curricular no encontrado.")
    }
    return response.curricularReference
  }

  const [raw, referenceAreas] = await Promise.all([
    api.get<RowsEnvelope<CurricularReferenceRow>>(url),
    fetchCurricularReferenceAreas(id),
  ])
  const areas = referenceAreas.map((area) => ({ id: area.id, code: "", name: area.name }))
  if (raw.rows?.length === 0) throw new Error("No se encontró el referente curricular.")
  return toCurricularReference(unwrapRow(raw), areas)
}

export const curricularReferenceQueryKey = (id: number) => curricularReferenceKeys.detalle(id)

export function useCurricularReferenceQuery(id: number) {
  return useQuery({
    meta: catalogoMeta(),
    queryKey: curricularReferenceQueryKey(id),
    queryFn: () => fetchCurricularReference(id),
    enabled: Number.isFinite(id),
  })
}
