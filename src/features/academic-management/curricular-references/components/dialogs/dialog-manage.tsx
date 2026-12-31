import { useEffect, useMemo, useRef, useState, type SubmitEvent } from "react"
import { z } from "zod"
import { useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { CheckIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { getErrorMessage } from "@/lib/api-client"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { CurricularReferenceDetailsForm } from "@/features/academic-management/curricular-references/components/forms/form-curricular-reference-details"
import { paths } from "@/config/paths"
import { createdReferenceId } from "@/features/academic-management/curricular-references/api/mutations/create"
import { useCreate } from "@/features/academic-management/curricular-references/api/mutations/use-create"
import { useUpdate } from "@/features/academic-management/curricular-references/api/mutations/use-update"
import { useCurricularReferenceQuery } from "@/features/academic-management/curricular-references/api/query/use-curricular-reference"
import {
  useCurricularReferenceAreasQuery,
  type CurricularReferenceArea,
} from "@/features/academic-management/curricular-references/api/query/use-curricular-reference-areas"
import { fetchCurricularReferenceImpact } from "@/features/academic-management/curricular-references/api/query/fetch-impact"
import {
  buildHighImpactAlerts,
  getChangedHighImpactFields,
  getRemovedItems,
  getVisibleAlerts,
  revertHighImpactFields,
  type HighImpactAlert,
} from "@/features/academic-management/curricular-references/utils/high-impact-alerts"
import { HighImpactDialog } from "@/features/academic-management/curricular-references/components/dialogs/dialog-high-impact"
import { LevelConflictDialog } from "@/features/academic-management/curricular-references/components/dialogs/dialog-level-conflict"
import {
  fetchConflictoActivacion,
  type ConflictoActivacion,
} from "@/features/academic-management/curricular-references/api/query/use-conflicto-activacion"
import { contarRotulo } from "@/features/academic-management/curricular-references/utils/plural-label"
import type { CurricularReferenceDraft } from "@/features/academic-management/curricular-references/api/types/curricular-reference"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import { queueNotice, useNotify } from "@/components/notice/notice-context"
import { NoticeBanner, type NoticeVariant } from "@/components/notice/notice-banner"
import { backendErrorField, focusFirstError } from "@/features/academic-management/curricular-references/utils/form-errors"
import {
  esEnfoqueFormativo,
  esEvaluacionCualitativa,
} from "@/features/academic-management/curricular-references/utils/catalogs"
import { findPredeterminado } from "@/features/establishment/employees/api/query/use-catalogs"

interface ManageCurricularReferenceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  curricularReferenceId?: number | null
  educationLevels: CatalogItem[]
  pedagogicalApproaches: CatalogItem[]
  evaluationTypes: CatalogItem[]
}

const EMPTY_AREAS: CurricularReferenceArea[] = []

function createInitialValues(): CurricularReferenceDraft {
  return {
    name: "",
    educationLevels: [],
    description: "",
    level1: "",
    level2: "",
    pedagogicalApproach: null,
    evaluationType: null,
    areaLabel: "",
    areas: [],
    instrument: "",
    instrumentDescription: "",
    executionLabel: "",
    regulation: "",
    active: false,
  }
}

const requiredText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, `Ingrese ${label}.`)
    .min(min, `Mínimo ${min} caracteres.`)
    .max(max, `Máximo ${max} caracteres.`)
// Opcional: vacío o con al menos `min` caracteres.
const optionalText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres.`)
    .refine((value) => value === "" || value.length >= min, `Mínimo ${min} caracteres.`)

const curricularReferenceSchema = z.object({
  name: requiredText("el nombre del referente", 4, 150),
  educationLevels: z
    .array(z.object({ id: z.number() }))
    .min(1, "Seleccione al menos un nivel educativo."),
  description: optionalText(10, 400),
  level1: requiredText("el rótulo de Nivel 1", 2, 50),
  level2: requiredText("el rótulo de Nivel 2", 2, 50),
  pedagogicalApproach: z
    .object({ id: z.number().nullish(), code: z.string().nullish(), name: z.string().nullish() })
    .nullish()
    .refine((item) => item?.id != null, { message: "Seleccione el enfoque pedagógico." }),
  evaluationType: z
    .object({ id: z.number().nullish(), code: z.string().nullish(), name: z.string().nullish() })
    .nullish()
    .refine((item) => item?.id != null, { message: "Seleccione el tipo de evaluación." }),
  areaLabel: requiredText("el rótulo de Área", 2, 50),
  instrument: requiredText("el rótulo de Secuencia de Actividades", 2, 50),
  executionLabel: requiredText("el rótulo de Ejecución", 2, 50),
  instrumentDescription: optionalText(10, 400),
  regulation: optionalText(3, 400),
}).superRefine((values, ctx) => {
  if (
    esEnfoqueFormativo(values.pedagogicalApproach) &&
    values.evaluationType?.id != null &&
    !esEvaluacionCualitativa(values.evaluationType)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["evaluationType"],
      message: "Los referentes de enfoque formativo requieren evaluación cualitativa.",
    })
  }
})

function validateCurricularReference(values: CurricularReferenceDraft): Record<string, string> {
  const result = curricularReferenceSchema.safeParse(values)
  if (result.success) return {}

  const errors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    errors[issue.path.join(".")] ??= issue.message
  }
  return errors
}

export function ManageCurricularReferenceDialog({
  open,
  onOpenChange,
  curricularReferenceId = null,
  educationLevels,
  pedagogicalApproaches,
  evaluationTypes,
}: ManageCurricularReferenceDialogProps) {
  const { notify } = useNotify()
  const navigate = useNavigate()
  const isEditMode = curricularReferenceId != null

  const { data: curricularReference, isPending: isDetailPending } = useCurricularReferenceQuery(
    curricularReferenceId ?? NaN,
  )

  const [formValues, setFormValues] = useState<CurricularReferenceDraft>(createInitialValues)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialValuesRef = useRef<CurricularReferenceDraft>(formValues)

  const [notice, setNotice] = useState<{ id: number; message: string; variant: NoticeVariant } | null>(null)
  const noticeIdRef = useRef(0)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)

  // Modal de alto impacto (Reglas 4, 5, 8, 9, 13, 14, 15).
  const [impactAlerts, setImpactAlerts] = useState<HighImpactAlert[]>([])
  const [isCheckingImpact, setIsCheckingImpact] = useState(false)
  const [levelConflict, setLevelConflict] = useState<ConflictoActivacion | null>(null)
  // Referente al que se va tras cerrar el formulario («Abrir el Referente en conflicto»).
  const [leaveTo, setLeaveTo] = useState<number | null>(null)
  // «Guardar como Inactivo» sobre un referente activo sin uso: el modal de impacto no sale y se confirma aparte.
  const [confirmInactive, setConfirmInactive] = useState(false)
  const isSubDialogOpen = confirmDiscardOpen || impactAlerts.length > 0 || levelConflict != null || confirmInactive

  function notifyInDialog(message: string, variant: NoticeVariant = "error") {
    noticeIdRef.current += 1
    setNotice({ id: noticeIdRef.current, message, variant })
  }
  const { data: referenceAreas = EMPTY_AREAS, isPending: isAreasPending } = useCurricularReferenceAreasQuery(
    curricularReferenceId ?? NaN,
  )
  const populatedRef = useRef(false)

  useEffect(() => {
    if (!open) {
      populatedRef.current = false
      setNotice(null)
      setConfirmDiscardOpen(false)
      setImpactAlerts([])
      setLevelConflict(null)
      setLeaveTo(null)
      setConfirmInactive(false)
      return
    }
    if (populatedRef.current) return

    if (isEditMode) {
      if (!curricularReference || isAreasPending) return
      const {
        id: _id,
        createdYear: _createdYear,
        deactivatedYear: _deactivatedYear,
        unitsInUse: _unitsInUse,
        activitiesInUse: _activitiesInUse,
        ...rest
      } = curricularReference
      const resolvedAreas = referenceAreas.map((area) => ({
        id: area.tareaAsignaturaId,
        code: "",
        name: area.name,
      }))
      const values = { ...rest, areas: resolvedAreas }
      setFormValues(values)
      initialValuesRef.current = values
    } else {
      const initial = createInitialValues()
      setFormValues(initial)
      initialValuesRef.current = initial
    }
    setFieldErrors({})
    populatedRef.current = true
  }, [open, isEditMode, curricularReference, referenceAreas, isAreasPending])

  // Al agregar: enfoque y tipo de evaluación arrancan en el predeterminado de
  // Listas valor, una vez por apertura (si el usuario lo quita, no se repone).
  const predeterminadosAplicadosRef = useRef(false)
  useEffect(() => {
    if (!open) {
      predeterminadosAplicadosRef.current = false
      return
    }
    if (isEditMode || !populatedRef.current || predeterminadosAplicadosRef.current) return
    if (pedagogicalApproaches.length === 0 || evaluationTypes.length === 0) return
    predeterminadosAplicadosRef.current = true
    const pedagogicalApproach = findPredeterminado(pedagogicalApproaches)
    const evaluationType = findPredeterminado(evaluationTypes)
    if (!pedagogicalApproach && !evaluationType) return
    const patch = (prev: CurricularReferenceDraft) => ({
      ...prev,
      pedagogicalApproach: prev.pedagogicalApproach ?? pedagogicalApproach ?? null,
      evaluationType: prev.evaluationType ?? evaluationType ?? null,
    })
    setFormValues(patch)
    initialValuesRef.current = patch(initialValuesRef.current)
  }, [open, isEditMode, pedagogicalApproaches, evaluationTypes, formValues])

  // Los errores se manejan en `save` (ahí se detecta el de la Regla 7).
  const createMutation = useCreate()
  const updateMutation = useUpdate()

  function handleFormChange(next: CurricularReferenceDraft) {
    setFormValues(next)
    if (Object.keys(fieldErrors).length > 0) {
      setFieldErrors(validateCurricularReference(next))
    }
  }

  // Los errores del backend van al campo que nombran o al banner.
  function handleSaveError(message: string) {
    setImpactAlerts([])
    setLevelConflict(null)
    setConfirmInactive(false)
    // 22023 / 23505 del backend: si nombra un campo, el error va en ese campo.
    const field = backendErrorField(message)
    if (field) {
      const errors = { [field]: message }
      setFieldErrors(errors)
      focusFirstError(errors)
      notifyInDialog("Revise el campo señalado antes de guardar.")
      return
    }
    notifyInDialog(message || "No fue posible guardar el referente curricular.")
  }

  // `isPending` llega en el render siguiente: un doble clic en el modal mandaría dos PATCH.
  const enviandoRef = useRef(false)

  async function save(values: CurricularReferenceDraft) {
    if (enviandoRef.current) return
    enviandoRef.current = true
    let createdId: number | undefined
    try {
      const result =
        isEditMode && curricularReference
          ? await updateMutation.mutateAsync({
              id: curricularReference.id,
              values,
              initial: initialValuesRef.current,
            })
          : await createMutation.mutateAsync(values)

      if (result.status === "error") {
        handleSaveError(result.message ?? "")
        return
      }
      if (!isEditMode) createdId = createdReferenceId(result)
    } catch (error) {
      // Se cierra el modal de impacto para que se vea el error del backend.
      handleSaveError(getErrorMessage(error))
      return
    } finally {
      enviandoRef.current = false
    }

    setImpactAlerts([])
    setLevelConflict(null)
    onOpenChange(false)
    // Un referente nuevo sigue en su Gestor de Contenido: el aviso lo muestra esa pantalla.
    if (createdId != null) {
      queueNotice("Referente guardado.")
      void navigate({ to: paths.app.gestionAcademicaReferentesCurricularesDetalle.getHref(createdId) })
      return
    }
    notify("Referente guardado.")
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors = validateCurricularReference(formValues)
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      notifyInDialog("Complete los campos obligatorios antes de guardar.")
      focusFirstError(errors)
      return
    }

    if (isEditMode && !isDirty) {
      onOpenChange(false)
      return
    }

    // Regla 7: con Estado = Activo se pregunta si otro referente activo ya cubre sus niveles.
    if (formValues.active) {
      setIsCheckingImpact(true)
      try {
        const conflict = await fetchConflictoActivacion({
          id: curricularReference?.id ?? null,
          nivelesIds: formValues.educationLevels.map((level) => level.id),
        })
        if (conflict) {
          setLevelConflict(conflict)
          return
        }
      } catch {
        // Sin la consulta (p. ej. sin red) el backend igual valida la Regla 7 al guardar.
      } finally {
        setIsCheckingImpact(false)
      }
    }

    await confirmarImpactoYGuardar(formValues)
  }

  // §2.1: los modales son bloqueantes, también al «Guardar como Inactivo» del conflicto de nivel.
  async function confirmarImpactoYGuardar(values: CurricularReferenceDraft, { pedirInactivar = false } = {}) {
    // Alto impacto: solo los campos con registros afectados abren modal.
    if (isEditMode && curricularReference) {
      const initial = initialValuesRef.current
      const fields = getChangedHighImpactFields(initial, values)
      if (fields.length > 0) {
        setIsCheckingImpact(true)
        try {
          const impact = await fetchCurricularReferenceImpact(curricularReference.id, {
            removedLevelIds: getRemovedItems(initial.educationLevels, values.educationLevels).map((l) => l.id),
            removedAreaIds: getRemovedItems(initial.areas, values.areas).map((a) => a.id),
          })
          // Los conteos de los cuatro modales salen del detalle del referente, no se recalculan.
          if (curricularReference.unitsInUse != null) impact.units = curricularReference.unitsInUse
          if (curricularReference.activitiesInUse != null) impact.activities = curricularReference.activitiesInUse
          const alerts = buildHighImpactAlerts(fields, initial, values, impact)
          if (alerts.length > 0) {
            setImpactAlerts(getVisibleAlerts(alerts))
            return
          }
        } catch (error) {
          notifyInDialog(getErrorMessage(error))
          return
        } finally {
          setIsCheckingImpact(false)
        }
      }
      if (pedirInactivar && initial.active) {
        setConfirmInactive(true)
        return
      }
    }

    await save(values)
  }

  function cancelHighImpact() {
    // Cancelar revierte los campos del modal y no guarda nada.
    const fields = impactAlerts.map((alert) => alert.field)
    setFormValues((prev) => revertHighImpactFields(prev, initialValuesRef.current, fields))
    setImpactAlerts([])
  }

  const isPending = createMutation.isPending || updateMutation.isPending || isCheckingImpact
  const isLoadingDetail = isEditMode && (isDetailPending || isAreasPending)

  const isDirty = JSON.stringify(formValues) !== JSON.stringify(initialValuesRef.current)
  const canSave = !isLoadingDetail && isDirty
  const usageNotice = useMemo(() => {
    const units = curricularReference?.unitsInUse ?? 0
    const activities = curricularReference?.activitiesInUse ?? 0
    if (!isEditMode || !curricularReference || units + activities === 0) return null
    return (
      `Este Referente ya tiene ${contarRotulo(units, curricularReference.instrument)} y ` +
      `${contarRotulo(activities, curricularReference.executionLabel)}. Si cambia el Enfoque o los rótulos de ` +
      "Secuencia de Actividades, Ejecución o Área, se le pedirá confirmar el cambio."
    )
  }, [isEditMode, curricularReference])

  function closeAndOpen(referenceId: number) {
    onOpenChange(false)
    void navigate({ to: paths.app.gestionAcademicaReferentesCurricularesDetalle.getHref(referenceId) })
  }

  function openConflicting(referenceId: number) {
    setLevelConflict(null)
    if (isDirty) {
      setLeaveTo(referenceId)
      setConfirmDiscardOpen(true)
      return
    }
    closeAndOpen(referenceId)
  }

  function requestClose() {
    if (isPending) return
    if (isDirty) {
      setConfirmDiscardOpen(true)
      return
    }
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose()
      }}
    >
      <DialogContent
        className="flex w-[min(95vw,64rem)] max-w-none sm:max-w-5xl max-h-[85vh] flex-col overflow-hidden p-0"
        inert={isSubDialogOpen}
      >
        <DialogHeader className="shrink-0 px-6 pt-6">
          <DialogTitle>{isEditMode ? "Editar referente curricular" : "Agregar referente curricular"}</DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Actualiza la información de este referente curricular."
              : "Completa la información para crear un nuevo referente curricular."}
          </DialogDescription>
          {/* Fijo con el título: no se pierde al hacer scroll en el formulario. */}
          <NoticeBanner
            notice={notice}
            onClose={() => setNotice(null)}
            variant={notice?.variant}
            autoCloseMs={notice?.variant === "error" ? 12000 : 4000}
            className="mt-2"
          />
        </DialogHeader>

        <div className="scrollbar-slim min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-6">

          {usageNotice ? (
            <Alert variant="info" className="mb-4">
              <InfoIcon />
              <AlertDescription>{usageNotice}</AlertDescription>
            </Alert>
          ) : null}
          {isLoadingDetail ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <form id="curricular-reference-form" onSubmit={handleSubmit}>
              <CurricularReferenceDetailsForm
                value={formValues}
                onChange={handleFormChange}
                educationLevels={educationLevels}
                pedagogicalApproaches={pedagogicalApproaches}
                evaluationTypes={evaluationTypes}
                errors={fieldErrors}
              />
            </form>
          )}
        </div>

        <DialogFooter className="m-0 shrink-0 items-center justify-end gap-2 px-6 pb-6">
          <NotaObligatorios className="mr-auto" />
          <Button
            size="sm"
            type="button"
            variant="outline"
            color="neutral"
            disabled={isPending}
            onClick={requestClose}
          >
            <XIcon data-icon="inline-start" />
            {isDirty ? "Cancelar" : "Cerrar"}
          </Button>
          <Button
            size="sm"
            type="submit"
            form="curricular-reference-form"
            variant="fill"
            color="primary"
            disabled={isPending || !canSave}
          >
            <CheckIcon data-icon="inline-start" />
            {isPending ? "Guardando..." : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>

      <HighImpactDialog
        open={impactAlerts.length > 0}
        alerts={impactAlerts}
        isPending={isPending}
        onConfirm={() => save(formValues)}
        onCancel={cancelHighImpact}
      />

      <HighImpactDialog
        open={confirmInactive}
        alerts={[]}
        isPending={isPending}
        title="Inactivar referente"
        confirmLabel="Inactivar"
        description={`El referente "${formValues.name.trim()}" quedará inactivo. Podrá activarlo de nuevo cuando lo necesite.`}
        onConfirm={() => save(formValues)}
        onCancel={() => {
          setConfirmInactive(false)
          setFormValues((prev) => ({ ...prev, active: true }))
        }}
      />

      <LevelConflictDialog
        conflict={levelConflict}
        isPending={isPending}
        onSaveInactive={() => {
          const inactive = { ...formValues, active: false }
          setFormValues(inactive)
          setLevelConflict(null)
          void confirmarImpactoYGuardar(inactive, { pedirInactivar: true })
        }}
        onCancel={() => setLevelConflict(null)}
        onOpenConflicting={openConflicting}
      />

      <ConfirmDiscardDialog
        open={confirmDiscardOpen}
        onOpenChange={(next) => {
          setConfirmDiscardOpen(next)
          if (!next) setLeaveTo(null)
        }}
        onConfirm={() => {
          setConfirmDiscardOpen(false)
          if (leaveTo != null) closeAndOpen(leaveTo)
          else onOpenChange(false)
        }}
      />
    </Dialog>
  )
}
