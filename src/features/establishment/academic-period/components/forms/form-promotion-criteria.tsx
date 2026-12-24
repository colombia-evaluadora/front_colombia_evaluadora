import { forwardRef, useEffect, useImperativeHandle, useState } from "react"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { useSelector } from "@tanstack/react-form"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"

import { useNotify, NoticeOutlet } from "@/components/notice/notice-context"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
} from "@/components/ui/combobox"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { CheckIcon, InfoIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Switch } from "@/components/ui/switch"

import { useUpdatePromotionCriteria } from "@/features/establishment/academic-period/api/mutations/update-promotion-criteria"
import type { SubjectOption } from "@/features/establishment/academic-period/api/query/use-subjects"
import type { AreaOption } from "@/features/establishment/academic-period/api/query/use-period-areas"
import type { CurriculumNodeOption } from "@/features/establishment/academic-period/api/types/curriculum-node"
import { pluralizeSubjectLabel } from "@/features/establishment/academic-period/utils/pluralize-subject-label"
import { DEFAULTS } from "@/features/establishment/academic-period/utils/promotion-criteria-values"
import { FormSection } from "@/features/establishment/academic-period/components/fields/form-section"
import { DecimalField } from "@/features/establishment/academic-period/components/fields/decimal-field"
import { GradeRequirementsField } from "@/features/establishment/academic-period/components/fields/grade-requirements-field"
import { RequiredSubjectsField } from "@/features/establishment/academic-period/components/fields/required-subjects-field"
import {
  promotionApprovalSchema,
  type PromotionApprovalValues,
} from "@/features/establishment/academic-period/api/schema"

const FORM_ID = "approval-parameters-form"

// Lo usa el Guardar del encabezado (período o grado); `discard` deshace al cambiar de pestaña.
export interface PromotionCriteriaHandle {
  /** Sin `gradeId` guarda el registro del período. */
  save: (gradeId?: number) => Promise<void>
  isDirty: () => boolean
  discard: () => void
}

interface PromotionCriteriaFormProps {
  hideSubmit: boolean
  readOnly: boolean
  academicPeriodId?: number
  gradeId?: number
  initialValues: PromotionApprovalValues
  subjectOptions: SubjectOption[]
  areaOptions: AreaOption[]
  curriculumNodes: CurriculumNodeOption[]
  subjectLabel: string
  onDirtyChange?: (dirty: boolean) => void
  // Pk de los requisitos propios guardados, por nombre en minúsculas (Regla 105).
  ownRequirementIds?: Map<string, number>
}

export const PromotionCriteriaForm = forwardRef<PromotionCriteriaHandle, PromotionCriteriaFormProps>(
  function PromotionCriteriaForm(
    {
      hideSubmit,
      readOnly,
      academicPeriodId,
      gradeId,
      initialValues,
      subjectOptions,
      areaOptions,
      curriculumNodes,
      subjectLabel,
      onDirtyChange,
      ownRequirementIds,
    },
    ref,
  ) {
    const subjectLabelPlural = pluralizeSubjectLabel(subjectLabel)
    const isGradeScope = gradeId != null
    const { notify } = useNotify()
    // Nodo elegido que espera confirmación porque vacía las obligatorias.
    const [pendingNode, setPendingNode] = useState<string | null>(null)

    const curriculumNodeItems: Record<string, string> = Object.fromEntries(
      curriculumNodes.map((o) => [o.key, o.label]),
    )

    const updatePromotionCriteria = useUpdatePromotionCriteria({
      mutationConfig: {
        onSuccess: (result) => {
          if (result.status === "error") {
            notify(result.message, { variant: "error" })
            return
          }
          if (!isGradeScope || !hideSubmit) {
            notify(SUCCESS_MESSAGES.promotionCriteria.updated)
          }
        },
      },
    })

    const form = useAppForm({
      defaultValues: initialValues,
      validators: {
        onSubmit: promotionApprovalSchema,
      },
      onSubmit: async ({ value, formApi }) => {
        if (academicPeriodId == null) {
          notify(SUCCESS_MESSAGES.promotionCriteria.updated)
          return
        }
        await updatePromotionCriteria.mutateAsync({
          academicPeriodId,
          gradeId: isGradeScope ? gradeId : undefined,
          values: value,
        })
        formApi.reset(value)
      },
    })

    useImperativeHandle(
      ref,
      () => ({
        save: async (id?: number) => {
          if (!form.state.isDirty || academicPeriodId == null) return
          await form.validateAllFields("submit")
          if (!form.state.isFieldsValid) {
            throw new Error("Revise los criterios de promoción: hay campos con errores.")
          }
          const values = form.state.values
          await updatePromotionCriteria.mutateAsync({ academicPeriodId, gradeId: id, values })
          form.reset(values)
        },
        isDirty: () => form.state.isDirty,
        discard: () => form.reset(),
      }),
      [updatePromotionCriteria, form, academicPeriodId],
    )

    const isDirty = useSelector(form.store, (s) => s.isDirty)
    useEffect(() => {
      onDirtyChange?.(isDirty)
    }, [isDirty, onDirtyChange])
    // Al desmontar (otro grado u otro período) ya no hay nada pendiente.
    useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])

    const applyAverageApproval = useSelector(
      form.store,
      (state) => state.values.applyAverageApproval,
    )
    const requiredCount = useSelector(form.store, (state) => state.values.requiredSubjects.length)
    const pendingIsArea = pendingNode === "AR"

    function changeNode(next: string) {
      setPendingNode(null)
      form.setFieldValue("curriculumNode", next)
      form.setFieldValue("requiredSubjects", [])
    }

    return (
      <FormDisabledProvider disabled={readOnly}>
        <form
          id={FORM_ID}
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          {!hideSubmit && <NoticeOutlet />}

          {!isGradeScope && (
            <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
              Registro único del período: estos valores se actualizan con Guardar. Cada grado puede
              ajustarlos para él en su pestaña Criterios de promoción del grado.
            </p>
          )}

          {readOnly ? null : <NotaObligatorios />}
          <FormSection title="Parámetros de aprobación">
            <div className="grid gap-x-4 gap-y-5 lg:grid-cols-2">
              <form.Field name="curriculumNode">
                {(field) => (
                  <Field variant="outlined">
                    <FieldLabel>
                      Nodo curricular<span data-required-mark="">*</span>
                    </FieldLabel>
                    <ComboboxField
                      disabled={readOnly}
                      items={curriculumNodeItems}
                      value={field.state.value}
                      onValueChange={(value) => {
                        if (!value || value === field.state.value) return
                        if (form.state.values.requiredSubjects.length > 0) setPendingNode(value)
                        else field.handleChange(value)
                      }}
                    >
                      <ComboboxFieldTrigger size="sm">
                        <ComboboxFieldValue placeholder="Seleccione" />
                      </ComboboxFieldTrigger>
                      <ComboboxFieldContent>
                        <ComboboxGroup>
                          {curriculumNodes.map((option) => (
                            <ComboboxFieldItem key={option.key} value={option.key}>
                              {option.label}
                            </ComboboxFieldItem>
                          ))}
                        </ComboboxGroup>
                      </ComboboxFieldContent>
                    </ComboboxField>
                  </Field>
                )}
              </form.Field>

              <form.AppField name="maxFailedRecovery">
                {(field) => (
                  <field.NumberField
                    label="Máx. reprobadas para nivelar"
                    required
                    valueAs="number"
                    maxDigits={2}
                    max={20}
                  />
                )}
              </form.AppField>

              <div>
                <form.Field name="absencePercentage">
                  {(field) => (
                    <DecimalField
                      suffix="%"
                      field={field}
                      label="Inasistencia para reprobar"
                      ayuda={`Porcentaje mínimo de inasistencia para reprobar una ${subjectLabel.toLowerCase()}`}
                      required
                    />
                  )}
                </form.Field>
              </div>

              <div>
                <form.Field name="complementaryForPromotion">
                  {(field) => (
                    <MarcoOpciones
                      id="complementary-for-promotion"
                      label="Exigir la complementaria"
                      ayuda="Exigir aprobar la formación de la matrícula complementaria para promover"
                      required
                      descripcion="Con Sí, la principal espera el resultado de la complementaria y no se promueve si ella quedó Reprobado."
                    >
                      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60">
                        <Switch
                          round
                          aria-labelledby="complementary-for-promotion-label"
                          checked={Boolean(field.state.value)}
                          disabled={readOnly}
                          onCheckedChange={(checked) => field.handleChange(checked)}
                        />
                        {field.state.value ? "Sí" : "No"}
                      </label>
                    </MarcoOpciones>
                  )}
                </form.Field>
              </div>
            </div>
          </FormSection>

          <FormSection title="Aprobación por rendimiento académico">
            <div className="grid gap-x-4 gap-y-5 lg:grid-cols-3">
            <form.Field name="applyAverageApproval">
              {(field) => (
                  <MarcoOpciones
                    id="apply-average-approval"
                    label="¿Aplica aprobación?"
                    ayuda="¿Aplica aprobación por rendimiento?"
                    required
                  >
                    <label className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60">
                      <Switch
                        round
                        aria-labelledby="apply-average-approval-label"
                        checked={Boolean(field.state.value)}
                        disabled={readOnly}
                        onCheckedChange={(applies) => {
                          field.handleChange(applies)
                          // Con No vuelven a su valor predeterminado (Regla 39).
                          if (!applies) {
                            form.setFieldValue("basePercentage", DEFAULTS.basePercentage)
                            form.setFieldValue(
                              "minimumSubjectPercentage",
                              DEFAULTS.minimumSubjectPercentage,
                            )
                          }
                        }}
                      />
                      {field.state.value ? "Sí" : "No"}
                    </label>
                  </MarcoOpciones>
              )}
            </form.Field>
              <form.Field name="basePercentage">
                {(field) => (
                  <DecimalField
                    suffix="%"
                    field={field}
                    label="Porcentaje base"
                    required={applyAverageApproval}
                    disabled={!applyAverageApproval}
                    description={applyAverageApproval ? undefined : "Se habilita con Sí."}
                  />
                )}
              </form.Field>
              <form.Field name="minimumSubjectPercentage">
                {(field) => (
                  <DecimalField
                    suffix="%"
                    field={field}
                    label={`Mínimo por Área/${subjectLabel}`}
                    ayuda={`Porcentaje mínimo de Área/${subjectLabel}`}
                    required={applyAverageApproval}
                    disabled={!applyAverageApproval}
                    description={applyAverageApproval ? undefined : "Se habilita con Sí."}
                  />
                )}
              </form.Field>
            </div>
          </FormSection>

          <FormSection
            title={`Área/${subjectLabelPlural} obligatorias para la aprobación`}
          >
            <form.Field name="requiredSubjects">
              {(field) => (
                <form.Subscribe selector={(state) => state.values.curriculumNode}>
                  {(curriculumNode) => {
                    const esArea = curriculumNode === "AR"
                    return (
                      <RequiredSubjectsField
                        field={field}
                        mode={esArea ? "AR" : "AS"}
                        areas={areaOptions}
                        subjects={subjectOptions}
                        emptyMessage={
                          esArea
                            ? "El período aún no tiene áreas."
                            : `El período aún no tiene ${subjectLabelPlural.toLowerCase()}.`
                        }
                      />
                    )
                  }}
                </form.Subscribe>
              )}
            </form.Field>
          </FormSection>

          {!isGradeScope && (
            <FormSection title="Requisitos de grado (último grado de la Media)">
              <form.Field name="complementaryRequired">
                {(complementary) => (
                  <form.Field name="normRequirements">
                    {(norm) => (
                      <form.Field name="ownRequirements">
                        {(own) => (
                          <GradeRequirementsField
                            complementary={complementary}
                            norm={norm}
                            own={own}
                            ownIds={ownRequirementIds}
                          />
                        )}
                      </form.Field>
                    )}
                  </form.Field>
                )}
              </form.Field>
            </FormSection>
          )}

          <AlertDialog
            open={pendingNode != null}
            onOpenChange={(open) => !open && setPendingNode(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <WarningIcon className="size-5 shrink-0 text-orange" aria-hidden />
                  Cambiar el Nodo curricular
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Se quitarán {requiredCount === 1 ? "la" : <>las <strong>{requiredCount}</strong></>} obligatoria
                  {requiredCount === 1 ? "" : "s"} para la aprobación elegida
                  {requiredCount === 1 ? "" : "s"}, porque ahora se eligen{" "}
                  <strong>{pendingIsArea ? "áreas" : subjectLabelPlural.toLowerCase()}</strong>.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel variant="outline" color="neutral">
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </AlertDialogCancel>
                <AlertDialogAction
                  color="primary"
                  onClick={() => pendingNode && changeNode(pendingNode)}
                >
                  <CheckIcon data-icon="inline-start" />
                  Cambiar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </form>
      </FormDisabledProvider>
    )
  },
)
