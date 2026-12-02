import { NORM_REQUIREMENTS } from "@/features/establishment/academic-period/api/schema"
import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import type { PromotionCriteria } from "@/features/establishment/academic-period/api/types/promotion-criteria"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

// Elemento de `mandatory_subjects` (jsonb) tal como lo arma
// `fn_criterio_prom_obtener` — ya trae el nombre resuelto, no solo el id.
interface MandatorySubjectRow {
  id: number
  type: "subject" | "area"
  subjectId: number | null
  subjectName: string | null
  areaId: number | null
  areaName: string | null
}

// Fila cruda de `GET /eval-col/periodos/:ID/criterio-promocion`
// (`fn_criterio_prom_obtener`, id_query 48). `:ID` = academic period id,
// `FK_GRADO` = opcional, filtra al override del grado cuando viene seteado;
// sin él la función devuelve el criterio por defecto del periodo (filas con
// `grade_id` NULL — ver `fn_criterio_prom_obtener` en el SQL).
interface PromotionCriteriaRow {
  id: number
  academic_period_id: number
  grade_id: number | null
  curriculum_node: string
  max_failed_recovery: number
  asignatura_obligatoria: "S" | "N"
  apply_average_approval: "S" | "N"
  base_percentage: number
  minimum_subject_percentage: number
  max_failed_for_average: number
  absence_percentage: number
  max_leveled_subjects: number
  mandatory_subjects: MandatorySubjectRow[]
  // Pendientes en el backend (Regla 105): sin ellas, No y ninguno.
  requisito_complementaria?: "S" | "N" | null
  requisitos_propios?: string[] | null
  requisitos_norma?: string[] | null
  exigir_complementaria?: "S" | "N" | null
  requisitos_propios_ids?: number[] | null
}

interface PromotionCriteriaResponse {
  rows: PromotionCriteriaRow[]
}

export function toPromotionCriteria(row: PromotionCriteriaRow): PromotionCriteria {
  return {
    curriculumNode: row.curriculum_node,
    maxFailedRecovery: row.max_failed_recovery,
    absencePercentage: row.absence_percentage,
    maxLeveledSubjects: row.max_leveled_subjects,
    applyAverageApproval: row.apply_average_approval === "S",
    basePercentage: row.base_percentage,
    minimumSubjectPercentage: row.minimum_subject_percentage,
    maxFailedForAverage: row.max_failed_for_average,
    requiredSubjects: (row.mandatory_subjects ?? [])
      .map((o) => (o.type === "subject" ? o.subjectId : o.areaId))
      .filter((id): id is number => id != null),
    complementaryRequired: row.requisito_complementaria === "S",
    // Los de la norma siempre aplican y no se configuran (5.5).
    normRequirements: NORM_REQUIREMENTS.map((r) => r.code),
    ownRequirements: row.requisitos_propios ?? [],
    ownRequirementIds: (row.requisitos_propios_ids ?? []).map(Number),
    complementaryForPromotion: row.exigir_complementaria === "S",
  }
}

export async function fetchPromotionCriteria(
  academicPeriodId: number,
  gradeId?: number
): Promise<PromotionCriteria | null> {
  const raw: PromotionCriteriaResponse = await api.get(
    `/eval-col/periodos/${academicPeriodId}/criterio-promocion`,
    {
      params: {
        FK_GRADO: gradeId ?? null,
      },
    }
  )
  const row = raw.rows?.[0]
  return row ? toPromotionCriteria(row) : null
}

export function usePromotionCriteriaQuery(
  academicPeriodId: number | undefined,
  gradeId?: number
) {
  return useQuery({
    queryKey: academicPeriodKeys.promotionCriteria.byPeriod(academicPeriodId ?? 0, gradeId),
    queryFn: () => fetchPromotionCriteria(academicPeriodId as number, gradeId),
    enabled: academicPeriodId != null,
  })
}
