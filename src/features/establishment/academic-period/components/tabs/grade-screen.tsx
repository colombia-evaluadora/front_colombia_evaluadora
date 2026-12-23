import { useRef, useState } from "react"
import { useSelector } from "@tanstack/react-form"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"
import { INCOMPLETE_FORM } from "@/lib/forms/messages"
import { cleanErrorMessage, getErrorMessage } from "@/lib/api-client"

import { TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import {
  NoticeOutlet,
  NoticeProvider,
  queueNotice,
  useNotify,
} from "@/components/notice/notice-context"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PERIOD_TAB_TRIGGER } from "@/features/establishment/academic-period/components/scroll-tabs-list"
import {
  ArrowLeftIcon,
  CaretRightIcon,
  FloppyDiskIcon,
  InfoIcon,
  SpinnerIcon,
  XIcon,
} from "@/components/ui/icons"
import { useReferenteCurricularQuery } from "@/features/planeador/api/query/use-referente-curricular-query"

import { useCreateGrade } from "@/features/establishment/academic-period/api/mutations/create-grade"
import { useUpdateGrade } from "@/features/establishment/academic-period/api/mutations/update-grade"
import { useAcademicPeriodQuery } from "@/features/establishment/academic-period/api/query/use-academic-period"
import { useTeachingLevelsQuery } from "@/features/establishment/academic-period/api/query/use-teaching-levels"
import {
  useGradosCatalogQuery,
  useJornadasQuery,
} from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import {
  gradeFormSchema,
  type GradeFormInput,
} from "@/features/establishment/academic-period/api/schema"
import type { Grade } from "@/features/establishment/academic-period/api/types/grade"
import { DeleteGradeDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-delete-grade"
import { FormSection } from "@/features/establishment/academic-period/components/fields/form-section"
import { GradeDataFields } from "@/features/establishment/academic-period/components/forms/form-grade-data"
import { TabGradeGroups } from "@/features/establishment/academic-period/components/tabs/tab-grade-groups"
import { TabStudyPlan } from "@/features/establishment/academic-period/components/tabs/tab-study-plan"
import {
  TabPromotionCriteria,
  type PromotionCriteriaHandle,
} from "@/features/establishment/academic-period/components/tabs/tab-promotion-criteria"
import { formValuesEqual } from "@/features/establishment/academic-period/utils/form-values-equal"
import { toPeriodTitle } from "@/features/establishment/academic-period/utils/period-title"
import {
  newGradeDefaults,
  periodScheduleOf,
  toGradePayload,
} from "@/features/establishment/academic-period/utils/grade-form"
import {
  PeriodReadOnlyNotice,
  usePeriodReadOnly,
} from "@/features/establishment/academic-period/utils/period-read-only"

const FORM_ID = "grade-form"

interface GradeScreenProps {
  academicPeriodId?: number
  // null = grado nuevo.
  gradeId: number | null
  grades: Grade[]
  onBack: () => void
  onCreated: (id: number) => void
}

// Pantalla del grado (Sección 5.3): datos arriba con Eliminar/Cancelar/Guardar
// en la cabecera y, después del primer guardado, Grupos, Plan de estudio y
// Criterios de promoción del grado.
export function GradeScreen({
  academicPeriodId,
  gradeId,
  grades,
  onBack,
  onCreated,
}: GradeScreenProps) {
  const { notify } = useNotify()
  const grade = gradeId != null ? grades.find((g) => g.id === gradeId) : undefined
  const isEditing = grade != null

  const { data: period } = useAcademicPeriodQuery(academicPeriodId)
  // Regla 16: con el período Cerrado el grado y sus pestañas son de solo lectura.
  const { readOnly } = usePeriodReadOnly()
  const { data: levels = [] } = useTeachingLevelsQuery()
  const { data: gradosCatalog = [] } = useGradosCatalogQuery()
  const { data: jornadas = [] } = useJornadasQuery()
  const periodJornadaId = period?.config.jornadaId
  const jornadaName = jornadas.find((j) => j.id === periodJornadaId)?.name
  const subtitle = period ? toPeriodTitle(period, jornadaName) : ""

  // El grado se guarda con el VALOR del catálogo; las filas del listado traen el nombre.
  const valorOf = (nameOrValor: string | undefined) =>
    gradosCatalog.find((o) => o.valor === nameOrValor || o.nombre === nameOrValor)?.valor ?? ""

  const periodSchedule = periodScheduleOf(period)

  const defaultValues: GradeFormInput = grade
    ? {
        teachingLevelId: grade.teachingLevelId,
        nombre: valorOf(grade.grado || grade.nombre),
        tieneGradoSiguiente: grade.tieneGradoSiguiente ?? false,
        gradoSiguiente: valorOf(grade.gradoSiguiente ?? grade.gradoSiguienteName),
        jornadasContinuidad: (grade.jornadasContinuidad ?? []).map((j) => j.id),
        personalizarHorario: grade.personalizarHorario ?? false,
        ...(grade.personalizarHorario
          ? {
              scheduleStartTime: grade.horaInicio ?? "",
              scheduleEndTime: grade.horaFin ?? "",
              defaultBlocksCount: grade.bloques ?? null,
              breaks: grade.recesos ?? [],
            }
          : periodSchedule),
      }
    : newGradeDefaults(periodJornadaId, periodSchedule)

  const promotionRef = useRef<PromotionCriteriaHandle>(null)
  const [promotionDirty, setPromotionDirty] = useState(false)
  const createGrade = useCreateGrade()
  const updateGrade = useUpdateGrade()
  const isSaving = createGrade.isPending || updateGrade.isPending

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: gradeFormSchema },
    // Sin esto, un error fuera de la vista dejaba Guardar sin respuesta.
    onSubmitInvalid: () => notify(INCOMPLETE_FORM, { variant: "error" }),
    onSubmit: async ({ value, formApi }) => {
      const payload = toGradePayload(value, jornadas)
      try {
        if (!isEditing) {
          const created = await createGrade.mutateAsync({ ...payload, academicPeriodId })
          // Se muestra en la página del grado ya creado.
          queueNotice(
            `${SUCCESS_MESSAGES.grade.created} Ahora puede agregar sus grupos y su plan de estudio.`,
          )
          onCreated(created.id)
          return
        }
        const result = await updateGrade.mutateAsync({ id: grade.id, values: payload })
        if (result.status === "error") {
          notify(cleanErrorMessage(result.message), { variant: "error" })
          return
        }
        formApi.reset(value)
        // Guardar también guarda los criterios de promoción del grado, si cambiaron.
        await promotionRef.current?.save(grade.id)
        notify(SUCCESS_MESSAGES.grade.updated)
      } catch (error) {
        notify(getErrorMessage(error), { variant: "error" })
      }
    },
  })

  // Guardar solo con cambios (también en los criterios de promoción); sin cambios, «Cerrar» en lugar de «Cancelar».
  const formChanged = useSelector(form.store, (s) => !formValuesEqual(s.values, defaultValues))
  const hayCambios = formChanged || promotionDirty
  function descartarCambios() {
    form.reset(defaultValues)
    promotionRef.current?.discard()
  }

  const [confirmDiscard, setConfirmDiscard] = useState(false)
  function requestBack() {
    if (isSaving) return
    if (hayCambios) {
      setConfirmDiscard(true)
      return
    }
    onBack()
  }

  const teachingLevelId = useSelector(form.store, (s) => s.values.teachingLevelId)
  const level = levels.find((l) => l.id === teachingLevelId)
  const isPreescolar = (level?.nombre ?? grade?.teachingLevelName ?? "")
    .toLowerCase()
    .includes("preescolar")
  const title = isEditing
    ? (gradosCatalog.find((o) => o.valor === defaultValues.nombre)?.nombre ?? grade.nombre)
    : "Nuevo grado"

  const { data: referente } = useReferenteCurricularQuery(gradeId ?? undefined, undefined)
  const isFormativo = referente?.esFormativo ?? false

  return (
    <>
      {/* Mismo encabezado fijo que el del período (TableScreenHeader). */}
      <TableScreenHeader>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-table-screen-title px-(--screen-spacing) py-4">
          {/* Una sola línea, como el prototipo (E.4.GRA.GRU.1): miga › título y el período en una etiqueta. */}
          <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1">
            <nav aria-label="Ruta">
              <button
                type="button"
                onClick={requestBack}
                // La miga es el regreso («← Grados ›»), como en `TableScreenTitle onVolver`.
                className="inline-flex items-center gap-1 text-base text-muted-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:underline focus-visible:outline-none"
              >
                <ArrowLeftIcon className="size-4" aria-hidden />
                Grados
                <CaretRightIcon className="size-4" aria-hidden />
              </button>
            </nav>
            <h1 className="font-heading truncate text-lg font-bold">{title}</h1>
            {subtitle && (
              <Badge variant="soft" color="info" className="ml-2">
                {/* En un nodo: el Badge pasa a minúsculas el texto suelto. */}
                <span>{subtitle}</span>
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isEditing && !readOnly && (
              <>
                <DeleteGradeDialog grade={grade} variant="button" onDeleted={onBack} />
                <span aria-hidden className="mx-1 h-6 w-px bg-border" />
              </>
            )}
            {!readOnly && (
              <Button
                size="sm"
                variant="outline"
                color="neutral"
                disabled={isSaving}
                onClick={() => (hayCambios ? descartarCambios() : onBack())}
              >
                <XIcon data-icon="inline-start" />
                {hayCambios ? "Cancelar" : "Cerrar"}
              </Button>
            )}
            {!readOnly && (
              <Button
                size="sm"
                color="primary"
                type="submit"
                form={FORM_ID}
                disabled={isSaving || !hayCambios}
                aria-busy={isSaving}
              >
                {isSaving ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                {isSaving ? "Guardando…" : "Guardar"}
              </Button>
            )}
          </div>
        </div>
      </TableScreenHeader>

      <TableScreenBody contentClassName="flex flex-col gap-4">
        <NoticeOutlet />
        <PeriodReadOnlyNotice what="el grado" />

        <FormDisabledProvider disabled={readOnly}>
          <form
            id={FORM_ID}
            onSubmit={(e) => {
              e.preventDefault()
              form.handleSubmit()
            }}
          >
            <FormSection title="Datos del grado">
              <GradeDataFields form={form} periodSchedule={periodSchedule} enModal={false} />
            </FormSection>
          </form>
        </FormDisabledProvider>

        {isEditing && gradeId != null && (
          <Tabs defaultValue="grupos" className="w-full min-w-0">
            <TabsList
              className="h-11 w-full justify-start gap-4 border-b border-border p-0"
            >
              <TabsTrigger value="grupos" className={PERIOD_TAB_TRIGGER}>
                Grupos
              </TabsTrigger>
              <TabsTrigger value="plan" className={PERIOD_TAB_TRIGGER}>
                Plan de estudio
              </TabsTrigger>
              <TabsTrigger value="promocion" className={PERIOD_TAB_TRIGGER}>
                Criterios de promoción del grado
              </TabsTrigger>
            </TabsList>
            <TabsContent value="grupos" className="pt-4">
              <NoticeProvider>
                <TabGradeGroups
                  gradeId={gradeId}
                  academicPeriodId={academicPeriodId}
                  grade={grade}
                />
              </NoticeProvider>
            </TabsContent>
            <TabsContent value="plan" className="pt-4">
              <NoticeProvider>
                <TabStudyPlan
                  academicPeriodId={academicPeriodId}
                  gradeId={gradeId}
                  gradeName={title}
                  isPreescolar={isPreescolar}
                  isFormativo={isFormativo}
                />
              </NoticeProvider>
            </TabsContent>
            {/* keepMounted: los cambios sin guardar siguen ahí al volver de otra pestaña y Guardar los ve. */}
            <TabsContent value="promocion" className="pt-4" keepMounted>
              {isFormativo && (
                // Regla 106, punto 5: con Referente Formativo los criterios no se aplican.
                <p className="mb-4 flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
                  <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
                  El Referente de este grado es Formativo: el cierre promueve siempre.
                </p>
              )}
              <NoticeProvider>
                <TabPromotionCriteria
                  ref={promotionRef}
                  hideSubmit
                  onDirtyChange={setPromotionDirty}
                  gradeId={gradeId}
                  gradeName={title}
                  periodTitle={subtitle}
                  academicPeriodId={academicPeriodId}
                  isPreescolar={isPreescolar}
                  // Referente Formativo: solo lectura con su aviso (Regla 106, punto 5).
                  readOnly={isFormativo}
                />
              </NoticeProvider>
            </TabsContent>
          </Tabs>
        )}

        <ConfirmDiscardDialog
          open={confirmDiscard}
          onOpenChange={setConfirmDiscard}
          onConfirm={() => {
            setConfirmDiscard(false)
            onBack()
          }}
        />
      </TableScreenBody>
    </>
  )
}
