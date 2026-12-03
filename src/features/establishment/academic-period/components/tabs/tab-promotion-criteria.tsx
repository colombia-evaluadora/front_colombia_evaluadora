import { forwardRef, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { InfoIcon } from "@/components/ui/icons"
import { formValuesEqual } from "@/features/establishment/academic-period/utils/form-values-equal"

import { usePromotionCriteriaQuery } from "@/features/establishment/academic-period/api/query/use-promotion-criteria"
import { useSubjectsQuery } from "@/features/establishment/academic-period/api/query/use-subjects"
import { usePeriodAreasQuery } from "@/features/establishment/academic-period/api/query/use-period-areas"
import { useCurriculumNodesQuery } from "@/features/establishment/academic-period/api/query/use-curriculum-nodes"
import { useGradeSubjectLabel } from "@/features/establishment/academic-period/api/query/use-study-plan-subject-label"
import {
  ownIdsByName,
  toFormValues,
} from "@/features/establishment/academic-period/utils/promotion-criteria-values"
import { usePeriodReadOnly } from "@/features/establishment/academic-period/utils/period-read-only"
import {
  PromotionCriteriaForm,
  type PromotionCriteriaHandle,
} from "@/features/establishment/academic-period/components/forms/form-promotion-criteria"
import { ResetPromotionCriteriaDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-reset-promotion-criteria"

export type { PromotionCriteriaHandle }

interface TabPromotionCriteriaProps {
  hideSubmit?: boolean
  academicPeriodId?: number
  gradeId?: number
  isPreescolar?: boolean
  // Nombre del grado para el encabezado "Criterios de promoción de [Grado]".
  gradeName?: string
  // Referente Formativo (Regla 106, punto 5): se muestran sin poder cambiarlos.
  readOnly?: boolean
  // Título del período ("IE Central · 2027 · …") para el diálogo de restablecer.
  periodTitle?: string
  /** Avisa si hay cambios sin guardar: los guarda el Guardar del encabezado. */
  onDirtyChange?: (dirty: boolean) => void
}

export const TabPromotionCriteria = forwardRef<PromotionCriteriaHandle, TabPromotionCriteriaProps>(
  function TabPromotionCriteria(
    {
      hideSubmit = false,
      academicPeriodId,
      gradeId,
      isPreescolar,
      gradeName,
      readOnly: formativoReadOnly = false,
      periodTitle,
      onDirtyChange,
    },
    ref,
  ) {
    // Formativo (prop) o período Cerrado / "Ver" (Regla 16).
    const { readOnly: periodReadOnly } = usePeriodReadOnly()
    const readOnly = formativoReadOnly || periodReadOnly
    const isGradeScope = gradeId != null
    const subjectLabel = useGradeSubjectLabel(gradeId, Boolean(isPreescolar))
    // Cambia la `key` del form para que relea los valores tras restablecer.
    const [resetCount, setResetCount] = useState(0)

    const { data: periodCriteria, isPending: periodLoading } =
      usePromotionCriteriaQuery(academicPeriodId)

    const { data: gradeCriteria, isPending: gradeLoading } = usePromotionCriteriaQuery(
      academicPeriodId,
      isGradeScope ? gradeId : undefined,
    )

    const criteria = isGradeScope ? (gradeCriteria ?? periodCriteria) : periodCriteria
    const isLoading = isGradeScope
      ? gradeLoading || (academicPeriodId != null && periodLoading)
      : periodLoading

    const { data: subjectOptions = [], isPending: isLoadingSubjects } =
      useSubjectsQuery(academicPeriodId)
    const { data: areaOptions = [], isPending: isLoadingAreas } =
      usePeriodAreasQuery(academicPeriodId)

    const { data: curriculumNodes = [], isPending: isLoadingCurriculumNodes } =
      useCurriculumNodesQuery()

    if (
      ((isGradeScope || academicPeriodId != null) && isLoading) ||
      isLoadingCurriculumNodes ||
      isLoadingSubjects ||
      isLoadingAreas
    ) {
      return (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )
    }

    // El grado tiene cambios propios si su registro difiere del período (Regla 57).
    const hasOwnChanges =
      isGradeScope &&
      gradeCriteria != null &&
      periodCriteria != null &&
      !formValuesEqual(toFormValues(gradeCriteria), toFormValues(periodCriteria))

    const form = (
      <PromotionCriteriaForm
        key={
          isGradeScope ? `grade-${gradeId}-${resetCount}` : `period-${academicPeriodId ?? "new"}`
        }
        ref={ref}
        hideSubmit={hideSubmit || readOnly}
        readOnly={readOnly}
        academicPeriodId={academicPeriodId}
        gradeId={gradeId}
        initialValues={toFormValues(criteria ?? {})}
        ownRequirementIds={ownIdsByName(criteria)}
        subjectOptions={subjectOptions}
        areaOptions={areaOptions}
        curriculumNodes={curriculumNodes}
        subjectLabel={subjectLabel}
        onDirtyChange={onDirtyChange}
      />
    )
    if (!isGradeScope) return form

    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-lg font-semibold">
              Criterios de promoción{gradeName ? ` de ${gradeName}` : " del grado"}
            </h4>
            {hasOwnChanges && (
              <Badge variant="soft" color="warning" className="border border-current/30">
                <span aria-hidden className="size-1.5 rounded-full bg-current" />
                Con cambios propios
              </Badge>
            )}
          </div>
          {!readOnly && (
            <ResetPromotionCriteriaDialog
              academicPeriodId={academicPeriodId}
              gradeId={gradeId}
              gradeName={gradeName}
              periodTitle={periodTitle}
              disabled={!hasOwnChanges}
              onReset={() => setResetCount((n) => n + 1)}
            />
          )}
        </div>
        {formativoReadOnly ? (
          <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
            El referente de este grado es Formativo: el cierre promueve siempre.
          </p>
        ) : null}
        {form}
      </div>
    )
  },
)
