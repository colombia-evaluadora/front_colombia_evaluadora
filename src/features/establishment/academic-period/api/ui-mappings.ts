import type { AcademicPeriodStatus } from "@/features/establishment/academic-period/api/types/academic-period"
import type { EvaluationPeriodStatus } from "@/features/establishment/academic-period/api/types/evaluation-period"
import { isNonApprovingType } from "@/features/establishment/academic-period/utils/rating-scale-duplicates"

type BadgeColor =
  | "primary"
  | "secondary"
  | "muted"
  | "destructive"
  | "info"
  | "warning"
  | "orange"
  | "success"
  | "neutral"
interface BadgeProps {
  variant: "soft" | "outline"
  color: BadgeColor
}

export const ACADEMIC_PERIOD_STATUS_BADGE: Record<AcademicPeriodStatus, BadgeProps> = {
  A: { variant: "soft", color: "success" },
  N: { variant: "soft", color: "secondary" },
  I: { variant: "soft", color: "info" },
  P: { variant: "soft", color: "warning" },
  // Cerrado en gris: ya no admite cambios, no es un error.
  C: { variant: "soft", color: "muted" },
}

export const EVALUATION_PERIOD_STATUS_BADGE: Record<
  EvaluationPeriodStatus,
  BadgeProps
> = {
  "1": { variant: "soft", color: "success" },
  "2": { variant: "soft", color: "neutral" },
}

export function evaluationPeriodStatusByDates(
  startDate: string,
  endDate: string,
  today: string,
): EvaluationPeriodStatus {
  return startDate <= today && today <= endDate ? "1" : "2"
}

// Por el nombre del tipo: «No aprobatoria» (o «Debilidad» en catálogos viejos) en rojo, el resto en verde.
export function ratingScaleTypeBadge(label: string | undefined): BadgeProps {
  return isNonApprovingType(label)
    ? { variant: "soft", color: "destructive" }
    : { variant: "soft", color: "success" }
}
