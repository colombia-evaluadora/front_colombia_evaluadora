import {
  NORM_REQUIREMENTS,
  type PromotionApprovalValues,
} from "@/features/establishment/academic-period/api/schema"

// Valores con los que nace el registro único del período (columna
// "Predeterminado" de la Sección 5.5).
export const DEFAULTS: PromotionApprovalValues = {
  curriculumNode: "AS",
  maxFailedRecovery: 2,
  absencePercentage: 25,
  maxLeveledSubjects: 2,
  applyAverageApproval: false,
  basePercentage: 25,
  minimumSubjectPercentage: 25,
  maxFailedForAverage: 1,
  requiredSubjects: [],
  complementaryRequired: false,
  complementaryForPromotion: false,
  normRequirements: NORM_REQUIREMENTS.map((r) => r.code),
  ownRequirements: [],
}

// Solo los campos del formulario: el pk de los requisitos va aparte (para renombrarlos).
export function toFormValues(
  criteria: Partial<PromotionApprovalValues> & { ownRequirementIds?: number[] },
) {
  const { ownRequirementIds: _ids, ...values } = criteria
  return { ...DEFAULTS, ...values }
}

export function ownIdsByName(
  criteria?: { ownRequirements?: string[]; ownRequirementIds?: number[] } | null,
) {
  const map = new Map<string, number>()
  criteria?.ownRequirements?.forEach((name, i) => {
    const id = criteria.ownRequirementIds?.[i]
    if (id != null) map.set(name.trim().toLowerCase(), id)
  })
  return map
}
