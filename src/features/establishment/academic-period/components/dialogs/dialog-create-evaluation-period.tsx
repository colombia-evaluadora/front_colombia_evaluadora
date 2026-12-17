import { useRef, useState } from "react"
import { addDays } from "date-fns"
import { useSelector } from "@tanstack/react-form"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { useAppForm } from "@/lib/forms"
import { ControlPointIcon, FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"

import { useNotify } from "@/components/notice/notice-context"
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

import { useCreateEvaluationPeriod } from "@/features/establishment/academic-period/api/mutations/create-evaluation-period"
import { useUpdateEvaluationPeriod } from "@/features/establishment/academic-period/api/mutations/update-evaluation-period"
import { useEvaluationPeriodsQuery } from "@/features/establishment/academic-period/api/query/use-evaluation-periods"
import { useAcademicPeriodQuery } from "@/features/establishment/academic-period/api/query/use-academic-period"
import type { EvaluationPeriod } from "@/features/establishment/academic-period/api/types/evaluation-period"
import { parseDateValue } from "@/lib/date-value"
import {
  makeEvaluationPeriodFormSchema,
  type EvaluationPeriodFormValues,
} from "@/features/establishment/academic-period/api/schema"
import { DecimalField } from "@/features/establishment/academic-period/components/fields/decimal-field"
import { formValuesEqual } from "@/features/establishment/academic-period/utils/form-values-equal"
import { toPeriodoLongTextInput } from "@/features/establishment/academic-period/utils/text-input"

const EMPTY: EvaluationPeriodFormValues = {
  nombre: "",
  abreviacion: "",
  startDate: "",
  endDate: "",
  peso: Number.NaN,
}

const FORM_ID = "evaluation-period-form"

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

interface CreateEvaluationPeriodDialogProps {
  academicPeriodId?: number
  period?: EvaluationPeriod
  /** Peso porcentual visible y obligatorio solo con el criterio por porcentaje (Regla 35). */
  usaPesos?: boolean
  /** Controlado desde la fila (Modificar): sin botón propio. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

// Agregar y Modificar período de evaluación (Sección 5.1; Reglas 30, 34, 35 y 36).
// Los errores salen bajo cada campo con los mensajes del back; el estado no se
// captura (lo calculan las fechas, Regla 37).
export function CreateEvaluationPeriodDialog({
  academicPeriodId,
  period,
  usaPesos = false,
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: CreateEvaluationPeriodDialogProps) {
  const isEditing = period != null
  const controlled = openProp !== undefined
  const [openState, setOpenState] = useState(false)
  const open = controlled ? openProp : openState
  const setOpen = (next: boolean) => (controlled ? onOpenChangeProp?.(next) : setOpenState(next))
  const { notify } = useNotify()

  const [notice, setNotice] = useState<{
    id: number
    message: string
    variant: NoticeVariant
  } | null>(null)
  const noticeIdRef = useRef(0)

  function notifyInDialog(message: string, options?: { variant?: NoticeVariant }) {
    noticeIdRef.current += 1
    setNotice({ id: noticeIdRef.current, message, variant: options?.variant ?? "error" })
  }

  const { data: academicPeriod } = useAcademicPeriodQuery(academicPeriodId)
  const academicPeriodStart = academicPeriod?.startDate ?? ""
  const academicPeriodEnd = academicPeriod?.endDate ?? ""
  const { data: allPeriodsData } = useEvaluationPeriodsQuery({
    filters: {},
    sorting: [],
    pageIndex: 0,
    pageSize: 1000,
    academicPeriodId,
    enabled: open,
  })
  const otherPeriods = (allPeriodsData?.rows ?? []).filter(
    (row) => !isEditing || row.id !== period.id,
  )
  const otherPeriodsWeightSum = otherPeriods.reduce((sum, row) => sum + (row.peso ?? 0), 0)

  // Regla 34: el primero (por fecha) con el que se cruza el rango.
  function overlappingPeriod(start: string, end: string) {
    const to = end && end >= start ? end : start
    return otherPeriods
      .filter((p) => start <= p.endDate && p.startDate <= to)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]
  }

  function nextOtherPeriodStart(start: string): string | undefined {
    return otherPeriods
      .map((p) => p.startDate)
      .filter((s) => s > start)
      .sort()[0]
  }

  const otherPeriodsDateRanges = otherPeriods.map((p) => ({
    from: parseDateValue(p.startDate) as Date,
    to: parseDateValue(p.endDate) as Date,
  }))
  const academicPeriodMinDate = parseDateValue(academicPeriodStart)
  const academicPeriodMaxDate = parseDateValue(academicPeriodEnd)

  const defaultValues: EvaluationPeriodFormValues = period
    ? {
        nombre: period.nombre,
        abreviacion: period.abreviacion,
        startDate: period.startDate,
        endDate: period.endDate,
        peso: period.peso ?? Number.NaN,
      }
    : EMPTY

  const createEvaluation = useCreateEvaluationPeriod({
    mutationConfig: {
      onSuccess: () => {
        form.reset()
        setOpen(false)
        notify(SUCCESS_MESSAGES.evaluationPeriod.created)
      },
      onError: (error) => {
        notifyInDialog(getErrorMessage(error))
      },
    },
  })

  const updateEvaluation = useUpdateEvaluationPeriod({
    mutationConfig: {
      onSuccess: () => {
        setOpen(false)
        notify(SUCCESS_MESSAGES.evaluationPeriod.updated)
      },
      onError: (error) => {
        notifyInDialog(getErrorMessage(error))
      },
    },
  })

  const isSaving = createEvaluation.isPending || updateEvaluation.isPending

  const schema = makeEvaluationPeriodFormSchema(usaPesos)
  const form = useAppForm({
    defaultValues,
    validators: {
      onChange: schema,
      onSubmit: schema,
    },
    onSubmit: ({ value }) => {
      // Sin pesos no se manda el peso: el back conserva el que hubiera.
      const values = {
        ...value,
        nombre: value.nombre.trim(),
        abreviacion: value.abreviacion.trim(),
        peso: usaPesos ? value.peso : Number.NaN,
      }
      if (isEditing) {
        updateEvaluation.mutate({ academicPeriodId, id: period.id, values })
      } else {
        createEvaluation.mutate({ ...values, academicPeriodId })
      }
    },
  })

  function handleOpenChange(next: boolean) {
    if (next) form.reset(defaultValues)
    setNotice(null)
    setOpen(next)
  }

  const { confirmDiscardOpen, requestClose, onOpenChange, discardDialogProps } = useGuardedDialog({
    isSaving,
    isDirty: () => !formValuesEqual(form.state.values, defaultValues),
    onOpen: () => handleOpenChange(true),
    onClose: () => handleOpenChange(false),
  })

  const values = useSelector(form.store, (s) => s.values)
  const hayCambios = !formValuesEqual(values, defaultValues)
  // Con pesos, las fechas y el peso van en una fila de tres; sin pesos, de dos.
  const fechaSpan = usaPesos ? "md:col-span-2" : "md:col-span-3"

  const title = isEditing ? "Modificar período de evaluación" : "Agregar período de evaluación"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {controlled ? null : (
        <DialogTrigger render={<Button color="primary" size="sm" />}>
          <ControlPointIcon data-icon="inline-start" />
          Agregar período de evaluación
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-2xl" inert={confirmDiscardOpen}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <NoticeBanner
          notice={notice}
          onClose={() => setNotice(null)}
          variant={notice?.variant}
          autoCloseMs={notice?.variant === "error" ? 12000 : 4000}
        />

        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="grid gap-x-4 gap-y-5 md:grid-cols-6"
        >
          <form.AppField
            name="nombre"
            validators={{
              onChange: ({ value }) =>
                otherPeriods.some((p) => sameText(p.nombre, value))
                  ? { message: "Ya existe un período de evaluación con ese Nombre." }
                  : undefined,
            }}
          >
            {(field) => (
              <div className="md:col-span-3">
              <field.TextField label="Nombre" transform={toPeriodoLongTextInput} required maxLength={100} showCounter placeholder="Primer período" />
              </div>
            )}
          </form.AppField>

          <form.AppField
            name="abreviacion"
            validators={{
              onChange: ({ value }) =>
                otherPeriods.some((p) => sameText(p.abreviacion, value))
                  ? { message: "Ya existe un período de evaluación con esa Abreviación." }
                  : undefined,
            }}
          >
            {(field) => (
              <div className="md:col-span-3">
              <field.TextField label="Abreviación" transform={toPeriodoLongTextInput} required maxLength={10} showCounter placeholder="PE1" />
              </div>
            )}
          </form.AppField>

          <form.AppField
            name="startDate"
            validators={{
              onChangeListenTo: ["endDate"],
              onChange: ({ value, fieldApi }) => {
                if (!value) return undefined
                if (academicPeriodStart && value < academicPeriodStart) {
                  return {
                    message:
                      "El primer período de evaluación no puede empezar antes del Inicio del período académico.",
                  }
                }
                if (academicPeriodEnd && value > academicPeriodEnd) {
                  return { message: "Las fechas deben estar dentro del período académico." }
                }
                const cruce = overlappingPeriod(value, fieldApi.form.getFieldValue("endDate"))
                if (cruce) {
                  return { message: `Se cruzan con el ${cruce.nombre}: ajuste las fechas.` }
                }
                return undefined
              },
            }}
          >
            {(field) => (
              <div className={fechaSpan}>
                <field.DateField
                  label="Fecha inicio"
                  required
                  disabledRanges={otherPeriodsDateRanges}
                  minDate={academicPeriodMinDate}
                  maxDate={academicPeriodMaxDate}
                />
              </div>
            )}
          </form.AppField>

          <form.AppField
            name="endDate"
            validators={{
              onChangeListenTo: ["startDate"],
              onChange: ({ value }) => {
                if (!value) return undefined
                if (academicPeriodEnd && value > academicPeriodEnd) {
                  return { message: "Las fechas deben estar dentro del período académico." }
                }
                return undefined
              },
            }}
          >
            {(field) => (
              <form.Subscribe selector={(state) => state.values.startDate}>
                {(startDate) => {
                  const dayAfterStart = startDate
                    ? addDays(parseDateValue(startDate) as Date, 1)
                    : undefined
                  const minEndDate =
                    dayAfterStart && (!academicPeriodMinDate || dayAfterStart > academicPeriodMinDate)
                      ? dayAfterStart
                      : academicPeriodMinDate
                  const nextStart = startDate ? nextOtherPeriodStart(startDate) : undefined
                  const dayBeforeNextStart = nextStart
                    ? addDays(parseDateValue(nextStart) as Date, -1)
                    : undefined
                  const maxEndDate =
                    dayBeforeNextStart &&
                    (!academicPeriodMaxDate || dayBeforeNextStart < academicPeriodMaxDate)
                      ? dayBeforeNextStart
                      : academicPeriodMaxDate
                  return (
                    <div className={fechaSpan}>
                      <field.DateField
                        label="Fecha fin"
                        required
                        disabledRanges={otherPeriodsDateRanges}
                        minDate={minEndDate}
                        maxDate={maxEndDate}
                      />
                    </div>
                  )
                }}
              </form.Subscribe>
            )}
          </form.AppField>

          {usaPesos && (
          <form.Field
            name="peso"
            validators={{
              onChange: ({ value }) =>
                Number.isFinite(value) && otherPeriodsWeightSum + value > 100
                  ? { message: "La suma de los pesos no puede superar el 100 %." }
                  : undefined,
            }}
          >
            {(field) => (
              <div className="md:col-span-2">
                <DecimalField field={field} label="Peso porcentual (%)" required suffix="%" />
              </div>
            )}
          </form.Field>
          )}
        </form>

        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button
            variant="outline"
            color="neutral"
            size="sm"
            type="button"
            disabled={isSaving}
            onClick={hayCambios ? () => form.reset(defaultValues) : requestClose}
          >
            <XIcon data-icon="inline-start" />
            {hayCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <form.Subscribe selector={(state) => state.canSubmit}>
            {(canSubmit) => (
              <Button
                size="sm"
                type="submit"
                color="primary"
                form={FORM_ID}
                disabled={isSaving || !canSubmit || !hayCambios}
                aria-busy={isSaving}
              >
                {isSaving ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                Guardar
              </Button>
            )}
          </form.Subscribe>
        </DialogFooter>
      </DialogContent>

      <ConfirmDiscardDialog {...discardDialogProps} />
    </Dialog>
  )
}
