import { useId, useRef, useState } from "react"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { useSelector } from "@tanstack/react-form"
import { useAppForm } from "@/lib/forms"
import {
  CheckIcon,
  ControlPointIcon,
  FloppyDiskIcon,
  PencilIcon,
  QuestionIcon,
  SpinnerIcon,
  XIcon,
} from "@/components/ui/icons"

import { useNotify } from "@/components/notice/notice-context"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { NoticeBanner, type NoticeVariant } from "@/components/notice/notice-banner"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { useGuardedDialog } from "@/features/establishment/academic-period/hooks/use-guarded-dialog"
import { getErrorMessage } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
  ComboboxSeparator,
} from "@/components/ui/combobox"
import { toFieldErrors } from "@/lib/forms"
import { useAvailableStudyPlanSubjectsQuery } from "../../api/query/use-available-study-plan-subjects-query"
import { useSubjectDetailsQuery } from "@/features/establishment/academic-period/api/query/use-subject-details-query"
import { usePromotionCriteriaQuery } from "@/features/establishment/academic-period/api/query/use-promotion-criteria"
import { QuickCreateSubjectDialog } from "./dialog-quick-create-subject"
import { useCreateStudyPlanItem } from "@/features/establishment/academic-period/api/mutations/create-study-plan"
import { useUpdateStudyPlanItem } from "@/features/establishment/academic-period/api/mutations/update-study-plan"
import { useEvaluationCriteriaQuery } from "@/features/establishment/academic-period/api/query/use-evaluation-criteria"
import { fetchGradeStudentsCursando } from "@/features/establishment/academic-period/api/query/use-study-plan-enrollment"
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
import { useEvaluationCriteriaOptionsQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import type { StudyPlanItem } from "@/features/establishment/academic-period/api/types/study-plan"
import {
  studyPlanFormSchema,
  type StudyPlanFormValues,
} from "@/features/establishment/academic-period/api/schema"
import { DecimalField } from "@/features/establishment/academic-period/components/fields/decimal-field"
import { formValuesEqual } from "@/features/establishment/academic-period/utils/form-values-equal"

const FORM_ID = "study-plan-form"
const CREATE_SUBJECT_VALUE = "__create_subject__"

interface CreateStudyPlanDialogProps {
  academicPeriodId?: number
  gradeId?: number
  item?: StudyPlanItem
  isPreescolar?: boolean
  isFormativo?: boolean
  subjectLabel?: string
}

// "Agregar asignatura" / "Modificar plan de estudio" (Sección 5.3).
export function CreateStudyPlanDialog({
  academicPeriodId,
  gradeId,
  item,
  isPreescolar,
  isFormativo,
  subjectLabel = "Asignatura",
}: CreateStudyPlanDialogProps) {
  const isEditing = item != null
  const subjectWord = subjectLabel.toLowerCase()
  const { notify } = useNotify()
  const [open, setOpen] = useState(false)
  const [createSubjectOpen, setCreateSubjectOpen] = useState(false)
  // Regla 98: antes de matricular la asignatura a los Cursando del grado, se confirma.
  const [confirmMatricular, setConfirmMatricular] = useState<{
    payload: StudyPlanFormValues
    cursando: number
  } | null>(null)

  const [notice, setNotice] = useState<{ id: number; message: string; variant: NoticeVariant } | null>(null)
  const noticeIdRef = useRef(0)
  function notifyInDialog(message: string) {
    noticeIdRef.current += 1
    setNotice({ id: noticeIdRef.current, message, variant: "error" })
  }

  const { data: criteria } = useEvaluationCriteriaQuery(academicPeriodId)
  const { data: criteriaOptions } = useEvaluationCriteriaOptionsQuery()
  const formatoHeredado = criteria?.gradingFormat ?? ""
  const criterioHeredado = criteria?.subjectGradeCriteria ?? ""
  const areaCriteriaLabel =
    criteriaOptions?.areaGradeCriteria.find((o) => o.key === criteria?.areaGradeCriteria)?.label ?? ""
  // El Porcentaje es obligatorio con "Cada asignatura tiene un porcentaje" (Regla 76).
  const porcentajeRequerido = areaCriteriaLabel.toLowerCase().includes("porcentaje")

  const tienePersonalizacion = item?.formatoCalificacion != null || item?.criterioNota != null
  const [personalizar, setPersonalizar] = useState(tienePersonalizacion)

  const defaultValues: StudyPlanFormValues = item
    ? {
        asignaturaId: item.asignaturaId,
        intensidadHoraria: item.intensidadHoraria,
        influenciaArea: item.influenciaArea,
        numeroCreditos: item.numeroCreditos,
        influyeDesempeno: item.influyeDesempeno,
        matriculaObligatoria: item.matriculaObligatoria ?? false,
        aprobacionObligatoria: item.aprobacionObligatoria ?? false,
        formatoCalificacion: item.formatoCalificacion ?? formatoHeredado,
        criterioNota: item.criterioNota ?? criterioHeredado,
      }
    : {
        // Los tres Sí/No arrancan en Sí (Reglas 64 a 66).
        asignaturaId: 0,
        intensidadHoraria: Number.NaN,
        influenciaArea: porcentajeRequerido ? Number.NaN : 100,
        numeroCreditos: 0,
        influyeDesempeno: true,
        matriculaObligatoria: true,
        aprobacionObligatoria: true,
        formatoCalificacion: formatoHeredado,
        criterioNota: criterioHeredado,
      }

  const { data: availableSubjects = [] } = useAvailableStudyPlanSubjectsQuery(gradeId, academicPeriodId)
  const asignaturaOptions =
    item && !availableSubjects.some((s) => s.id === item.asignaturaId)
      ? [{ id: item.asignaturaId, label: item.asignatura }, ...availableSubjects]
      : availableSubjects
  const { data: subjectDetails = [] } = useSubjectDetailsQuery(academicPeriodId)

  // Regla 106: si la asignatura (o su área, con Nodo Área) es obligatoria para
  // la aprobación, Cuenta para la promoción queda en Sí y bloqueada.
  const { data: periodPromotion } = usePromotionCriteriaQuery(academicPeriodId)
  const { data: gradePromotion } = usePromotionCriteriaQuery(academicPeriodId, gradeId)
  const promotion = gradePromotion ?? periodPromotion

  const createStudyPlanItem = useCreateStudyPlanItem({
    mutationConfig: {
      onSuccess: () => {
        notify(`${subjectLabel} agregada al plan de estudio.`)
        close()
      },
      onError: (error) => notifyInDialog(getErrorMessage(error)),
    },
  })
  const updateStudyPlanItem = useUpdateStudyPlanItem({
    mutationConfig: {
      onSuccess: (result) => {
        if (result.status === "error") {
          notifyInDialog(result.message)
          return
        }
        notify(SUCCESS_MESSAGES.studyPlan.updated)
        close()
      },
      onError: (error) => notifyInDialog(getErrorMessage(error)),
    },
  })
  const isSaving = createStudyPlanItem.isPending || updateStudyPlanItem.isPending

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: studyPlanFormSchema },
    onSubmit: async ({ value }) => {
      // Con Personalizar en No usa el Formato y el Criterio del período (Regla 61).
      const payload: StudyPlanFormValues = personalizar
        ? value
        : { ...value, formatoCalificacion: "", criterioNota: "" }
      // Regla 98: agregarla obligatoria, o pasarla de No a Sí, la matricula a los Cursando.
      const matricula =
        payload.matriculaObligatoria &&
        gradeId != null &&
        (!isEditing || !item.matriculaObligatoria || payload.asignaturaId !== item.asignaturaId)
      if (matricula) {
        try {
          const cursando = await fetchGradeStudentsCursando(gradeId)
          if (cursando > 0) {
            setConfirmMatricular({ payload, cursando })
            return
          }
        } catch (error) {
          notifyInDialog(getErrorMessage(error))
          return
        }
      }
      save(payload)
    },
  })

  function save(payload: StudyPlanFormValues) {
      if (isEditing) {
        updateStudyPlanItem.mutate({
          codigo: item.codigo,
          gradeId: gradeId as number,
          values: { ...payload, codigo: item.codigo },
        })
      } else {
        createStudyPlanItem.mutate({ ...payload, academicPeriodId, gradeId })
      }
  }

  const values = useSelector(form.store, (s) => ({
    asignaturaId: s.values.asignaturaId,
    aprobacionObligatoria: s.values.aprobacionObligatoria,
  }))
  const selected = subjectDetails.find((s) => s.id === values.asignaturaId)
  const isMandatoryForApproval =
    promotion != null &&
    selected != null &&
    (promotion.curriculumNode === "AR"
      ? promotion.requiredSubjects.includes(selected.areaId)
      : promotion.requiredSubjects.includes(selected.id))

  const formChanged = useSelector(form.store, (s) => !formValuesEqual(s.values, defaultValues))
  const hayCambios = formChanged || personalizar !== tienePersonalizacion

  function descartarCambios() {
    form.reset(defaultValues)
    setPersonalizar(tienePersonalizacion)
  }

  function close() {
    setOpen(false)
    setNotice(null)
    form.reset(defaultValues)
    setPersonalizar(tienePersonalizacion)
  }

  const { confirmDiscardOpen, requestClose, onOpenChange, discardDialogProps } = useGuardedDialog({
    isSaving,
    isDirty: () => !formValuesEqual(form.state.values, defaultValues) || personalizar !== tienePersonalizacion,
    onOpen: () => {
      form.reset(defaultValues)
      setOpen(true)
      setNotice(null)
    },
    onClose: close,
  })

  const formatoOptions = (criteriaOptions?.gradingFormat ?? []).map((o) => ({ value: o.key, label: o.label }))
  const criterioOptions = (criteriaOptions?.subjectGradeCriteria ?? []).map((o) => ({ value: o.key, label: o.label }))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {isEditing ? (
        <Tooltip>
          <TooltipTrigger
            render={<DialogTrigger render={<Button variant="ghost" color="neutral" size="icon-sm" />} />}
          >
            <span className="sr-only">Modificar {item.asignatura}</span>
            <PencilIcon />
          </TooltipTrigger>
          <TooltipContent>Modificar</TooltipContent>
        </Tooltip>
      ) : (
        <DialogTrigger render={<Button color="primary" size="sm" />}>
          <ControlPointIcon data-icon="inline-start" />
          Agregar {subjectWord}
        </DialogTrigger>
      )}
      <DialogContent
        className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-4xl"
        inert={confirmDiscardOpen || createSubjectOpen}
      >
        <DialogHeader className="shrink-0 px-6 pt-6">
          <DialogTitle>{isEditing ? `Modificar ${subjectWord}` : `Agregar ${subjectWord}`}</DialogTitle>
        </DialogHeader>

        <div className="scrollbar-slim flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pb-1">
          <NoticeBanner
            notice={notice}
            onClose={() => setNotice(null)}
            variant={notice?.variant}
            autoCloseMs={12000}
          />

          <form
            id={FORM_ID}
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              form.handleSubmit()
            }}
            className="flex flex-col gap-5"
          >
            <form.Field
              name="asignaturaId"
              listeners={{
                onChange: ({ value }) => {
                  const subject = subjectDetails.find((s) => s.id === value)
                  const forced =
                    promotion != null &&
                    subject != null &&
                    (promotion.curriculumNode === "AR"
                      ? promotion.requiredSubjects.includes(subject.areaId)
                      : promotion.requiredSubjects.includes(subject.id))
                  if (forced) form.setFieldValue("aprobacionObligatoria", true)
                },
              }}
            >
              {(field) => {
                const invalid = form.state.submissionAttempts > 0 && !field.state.meta.isValid
                return (
                  <Field variant="outlined" data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>
                      {subjectLabel}
                      <span data-required-mark="">*</span>
                    </FieldLabel>
                    <ComboboxField
                      items={Object.fromEntries(asignaturaOptions.map((o) => [String(o.id), o.label]))}
                      value={field.state.value ? String(field.state.value) : ""}
                      onValueChange={(value) => {
                        if (value === CREATE_SUBJECT_VALUE) {
                          setCreateSubjectOpen(true)
                          return
                        }
                        if (value) field.handleChange(Number(value))
                      }}
                    >
                      <ComboboxFieldTrigger id={field.name} aria-invalid={invalid || undefined}>
                        <ComboboxFieldValue placeholder="Seleccione" />
                      </ComboboxFieldTrigger>
                      <ComboboxFieldContent>
                        <ComboboxGroup>
                          {asignaturaOptions.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              Todas las {subjectWord}s del período ya están en el plan.
                            </div>
                          ) : (
                            asignaturaOptions.map((option) => (
                              <ComboboxFieldItem key={option.id} value={String(option.id)} title={option.label}>
                                {option.label}
                              </ComboboxFieldItem>
                            ))
                          )}
                        </ComboboxGroup>
                        <ComboboxSeparator />
                        <ComboboxGroup>
                          <ComboboxFieldItem value={CREATE_SUBJECT_VALUE} className="text-primary">
                            <span className="inline-flex items-center gap-1.5">
                              <ControlPointIcon />
                              Crear {subjectWord}
                            </span>
                          </ComboboxFieldItem>
                        </ComboboxGroup>
                      </ComboboxFieldContent>
                    </ComboboxField>
                    {invalid && <FieldError errors={toFieldErrors(field.state.meta.errors)} />}
                  </Field>
                )
              }}
            </form.Field>

            {/* La primera columna, más ancha: «Influye en el rendimiento académico» no cabe en un tercio. */}
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[1.25fr_1fr_1fr]">
              {/* Preescolar y formativos no se califican: no hay rendimiento que influir. */}
              {!isPreescolar && !isFormativo && (
                <form.Field name="influyeDesempeno">
                  {(field) => (
                    <YesNo
                      label="Influye en el rendimiento académico"
                      value={field.state.value}
                      onChange={(v) => field.handleChange(v)}
                      disabled={!values.aprobacionObligatoria}
                      description={
                        values.aprobacionObligatoria ? undefined : "Con Cuenta para la promoción en No, queda en No."
                      }
                    />
                  )}
                </form.Field>
              )}
              <form.Field name="matriculaObligatoria">
                {(field) => (
                  <YesNo
                    label="Matrícula obligatoria"
                    value={field.state.value}
                    onChange={(v) => field.handleChange(v)}
                  />
                )}
              </form.Field>
              {!isFormativo && (
                <form.Field
                  name="aprobacionObligatoria"
                  listeners={{
                    // Regla 66: sin aprobación obligatoria no influye en el rendimiento.
                    onChange: ({ value }) => {
                      if (!value) form.setFieldValue("influyeDesempeno", false)
                    },
                  }}
                >
                  {(field) => (
                    <YesNo
                      label="Cuenta para la promoción"
                      value={field.state.value}
                      onChange={(v) => field.handleChange(v)}
                      disabled={isMandatoryForApproval}
                      description={
                        isMandatoryForApproval
                          ? "Está en las obligatorias para la aprobación de los Criterios de promoción."
                          : undefined
                      }
                    />
                  )}
                </form.Field>
              )}
            </div>

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <form.AppField name="intensidadHoraria">
                {(field) => (
                  <field.NumberField
                    label="Intensidad horaria"
                    required
                    valueAs="number"
                    maxDigits={2}
                    suffix="bloques/semana"
                    placeholder="Agregar"
                  />
                )}
              </form.AppField>
              {/* Solo con "Cada [Área] tiene un porcentaje"; si no, se guarda 100 y no se usa (Regla 76). */}
              {porcentajeRequerido && (
                <form.Field name="influenciaArea">
                  {(field) => (
                    <DecimalField
                      field={field}
                      label="Porcentaje"
                      suffix="%"
                      required
                      description={selected?.areaNombre ? `Peso relativo dentro de ${selected.areaNombre}.` : undefined}
                    />
                  )}
                </form.Field>
              )}
            </div>

            {!isFormativo && (
              <>
                <MarcoOpciones
                  id="study-plan-personalizar-marco"
                  label={
                    <span className="inline-flex items-center gap-1">
                      Personalizar
                      <Tooltip>
                        <TooltipTrigger
                          render={<button type="button" className="text-muted-foreground" aria-label="Ayuda: Personalizar" />}
                        >
                          <QuestionIcon className="size-4" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          Con Sí, la {subjectWord} usa su propio Formato de calificación y Criterio solo en este grado.
                        </TooltipContent>
                      </Tooltip>
                    </span>
                  }
                >
                  <label className="flex w-fit cursor-pointer items-center gap-2">
                    <Switch
                      id="study-plan-personalizar"
                      round
                      size="sm"
                      aria-labelledby="study-plan-personalizar-marco-label"
                      checked={personalizar}
                      onCheckedChange={(checked) => {
                        setPersonalizar(checked)
                        if (!checked) {
                          form.setFieldValue("formatoCalificacion", formatoHeredado)
                          form.setFieldValue("criterioNota", criterioHeredado)
                        }
                      }}
                    />
                    <span className={personalizar ? undefined : "text-muted-foreground"}>{personalizar ? "Sí" : "No"}</span>
                  </label>
                </MarcoOpciones>
                <form.AppField name="formatoCalificacion">
                  {(field) => (
                    <field.SelectField
                      label="Formato de calificación"
                      required
                      disabled={!personalizar}
                      description={
                        personalizar
                          ? undefined
                          : `Con Personalizar en No, la ${subjectWord} usa el Formato de calificación del período (Criterios de evaluación).`
                      }
                      options={formatoOptions}
                    />
                  )}
                </form.AppField>
                <form.AppField name="criterioNota">
                  {(field) => (
                    <field.SelectField
                      label={`Criterio para calcular la nota de la ${subjectWord}`}
                      required
                      disabled={!personalizar}
                      options={criterioOptions}
                    />
                  )}
                </form.AppField>
              </>
            )}
          </form>
        </div>

        <DialogFooter className="m-0 shrink-0 px-6 pb-6">
          <NotaObligatorios className="self-center sm:mr-auto" />
          <Button variant="outline" color="neutral" size="sm" type="button"
            onClick={hayCambios ? descartarCambios : requestClose}
            disabled={isSaving}
          >
            <XIcon data-icon="inline-start" />
            {hayCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <Button size="sm" type="submit" color="primary" form={FORM_ID} disabled={isSaving || !hayCambios} aria-busy={isSaving}>
            {isSaving ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : isEditing ? (
              <FloppyDiskIcon data-icon="inline-start" />
            ) : (
              <ControlPointIcon data-icon="inline-start" />
            )}
            {isEditing ? "Guardar" : "Agregar"}
          </Button>
        </DialogFooter>
      </DialogContent>

      <QuickCreateSubjectDialog
        academicPeriodId={academicPeriodId}
        open={createSubjectOpen}
        onOpenChange={setCreateSubjectOpen}
        onSaved={(created) => form.setFieldValue("asignaturaId", created.id)}
        isPreescolar={isPreescolar}
        subjectLabel={subjectLabel}
      />
      <ConfirmDiscardDialog {...discardDialogProps} />
      <AlertDialog open={confirmMatricular != null} onOpenChange={(next) => !next && setConfirmMatricular(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Matricular {asignaturaOptions.find((s) => s.id === values.asignaturaId)?.label ?? `la ${subjectWord}`} a los
              estudiantes del grado
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se matriculará a{" "}
              <strong>
                {confirmMatricular?.cursando} {confirmMatricular?.cursando === 1 ? "estudiante" : "estudiantes"}
              </strong>{" "}
              en estado Cursando del grado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const pending = confirmMatricular
                setConfirmMatricular(null)
                if (pending) save(pending.payload)
              }}
            >
              <CheckIcon data-icon="inline-start" />
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  )
}

function YesNo({
  label,
  value,
  onChange,
  disabled,
  description,
}: {
  label: string
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
  description?: string
}) {
  const id = useId()
  return (
    <MarcoOpciones id={id} label={label} required descripcion={description}>
      <label
        className={cn(
          "flex w-fit items-center gap-2",
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        )}
      >
        <Switch round size="sm" checked={value} disabled={disabled} onCheckedChange={onChange} aria-labelledby={`${id}-label`} />
        <span className={value ? undefined : "text-muted-foreground"}>{value ? "Sí" : "No"}</span>
      </label>
    </MarcoOpciones>
  )
}
