export interface PromotionCriteria {
  curriculumNode: string
  maxFailedRecovery: number
  absencePercentage: number
  maxLeveledSubjects: number
  applyAverageApproval: boolean
  basePercentage: number
  minimumSubjectPercentage: number
  maxFailedForAverage: number
  requiredSubjects: number[]
  // Requisitos de grado del último grado de la Media (Regla 105).
  complementaryRequired: boolean
  // Requisitos de la norma marcados (códigos de NORM_REQUIREMENTS).
  normRequirements: string[]
  ownRequirements: string[]
  // Pk de cada requisito propio, en el mismo orden (para renombrarlo, Regla 105).
  ownRequirementIds?: number[]
  // Exigir aprobar la complementaria para promover (Parámetros de aprobación).
  complementaryForPromotion: boolean
}

export interface MutationResult {
  status: "ok" | "error"
  message: string
}
