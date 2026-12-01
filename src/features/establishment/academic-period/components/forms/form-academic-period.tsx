import { useEffect, useRef } from "react"
import { addDays, format } from "date-fns"
import { useSelector } from "@tanstack/react-form"
import { isFieldInvalid, useAppForm, FormDisabledProvider } from "@/lib/forms"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { WarningIcon } from "@/components/ui/icons"
import { FormSection } from "@/features/establishment/academic-period/components/fields/form-section"
import {
  asScheduleForm,
  JornadaScheduleFields,
} from "@/features/establishment/academic-period/components/fields/jornada-schedule-fields"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
} from "@/components/ui/combobox"

import {
  sedesParaRegistroNuevo,
  useSedeOptionsQuery,
} from "@/features/establishment/academic-period/api/query/use-sede-options"
import {
  useAcademicPeriodStatusesQuery,
  useJornadasQuery,
} from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { usePreviousCycleQuery } from "@/features/establishment/academic-period/api/query/use-previous-cycle-query"
import { usePeriodContextQuery } from "@/features/establishment/academic-period/api/query/use-period-context-query"
import { usePredeterminadoQuery } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import {
  academicPeriodFormSchema,
  ENROLLMENT_MODALITIES,
  getModalityCycles,
  type AcademicPeriodFormInput,
  type AcademicPeriodFormValues,
} from "@/features/establishment/academic-period/api/schema"
import { parseDateValue } from "@/lib/date-value"

// yyyy-MM-dd → dd/MM/yyyy para los mensajes.
const formatDate = (value: string) => {
  const date = parseDateValue(value)
  return date ? format(date, "dd/MM/yyyy") : value
}
import { aNumero, resolverOpcion } from "@/features/assistant/lib/campos-ui"
import { useFormularioTanstackAsistente } from "@/features/assistant/lib/formulario-tanstack"

interface AcademicPeriodFormProps {
  id: string
  defaultValues?: Partial<AcademicPeriodFormInput>
  onSubmit: (values: AcademicPeriodFormValues) => void
  onDirtyChange?: (isDirty: boolean) => void
  onValidChange?: (isValid: boolean) => void
  savedToken?: number
  /** Id del periodo en edición; sin él el formulario está creando. */
  currentPeriodId?: number
  /** Período Cerrado o en "Ver": todo el formulario en solo lectura (Regla 16). */
  readOnly?: boolean
  /** Período reabierto: el Fin no se cambia, su estado lo rige "Cerrar de nuevo el". */
  lockEndDate?: boolean
}

const EMPTY_VALUES: AcademicPeriodFormInput = {
  startDate: "",
  endDate: "",
  enrollmentDeadline: "",
  sedeId: "",
  previousPeriodId: null,
  statusId: 0,
  jornadaId: 0,
  enrollmentModality: "ANUAL",
  cycle: 1,
  reservationEnabled: false,
  generateNextGrades: false,
  copyScalesAndCriteria: false,
  copyPreviousYear: false,
  defaultBlocksCount: null,
  scheduleStartTime: "",
  scheduleEndTime: "",
  breaks: [],
}

const MODALITY_OPTIONS = ENROLLMENT_MODALITIES.map((m) => ({ value: m.value, label: m.label }))

interface SwitchRowProps {
  id: string
  label: string
  description: string
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}

function SwitchRow({ id, label, description, checked, disabled, onChange }: SwitchRowProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="flex w-fit cursor-pointer items-center gap-3">
        <Switch
          id={id}
          checked={checked}
          disabled={disabled}
          onCheckedChange={onChange}
          className="rounded-full [&_[data-slot=switch-thumb]]:rounded-full"
        />
        <span className="text-sm">{label}</span>
      </label>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  )
}

/** Bloque plegable del formulario. `keepMounted`: los campos cerrados siguen validando. */
export function AcademicPeriodForm({
  id,
  defaultValues,
  onSubmit,
  onDirtyChange,
  onValidChange,
  savedToken = 0,
  currentPeriodId,
  readOnly = false,
  lockEndDate = false,
}: AcademicPeriodFormProps) {
  const initialValues = {
    ...EMPTY_VALUES,
    ...defaultValues,
  } satisfies AcademicPeriodFormInput

  const { data: todasLasSedes = [] } = useSedeOptionsQuery()
  const { data: todasLasJornadas = [] } = useJornadasQuery()
  const { data: statusOptions = [] } = useAcademicPeriodStatusesQuery()
  const isCreating = currentPeriodId == null

  const form = useAppForm({
    defaultValues: initialValues,
    validators: {
      onChange: academicPeriodFormSchema,
      onSubmit: academicPeriodFormSchema,
    },
    onSubmit: ({ value }) => {
      onSubmit(academicPeriodFormSchema.parse(value))
    },
  })

  // Regla 100: solo sedes Activas (la guardada se conserva al editar). Regla 84: solo
  // las jornadas de la sede elegida (y la guardada, aunque la sede ya no la ofrezca).
  const sedeId = useSelector(form.store, (state) => state.values.sedeId)
  const cycle = useSelector(form.store, (state) => state.values.cycle)
  const generateNextGrades = useSelector(form.store, (state) => state.values.generateNextGrades)
  const jornadaId = useSelector(form.store, (state) => state.values.jornadaId)
  const startDate = useSelector(form.store, (state) => state.values.startDate)
  const modality = useSelector(form.store, (state) => state.values.enrollmentModality)

  // Regla 96: copiar y generar solo se ofrecen si el ciclo anterior existe.
  const { data: previousCycle } = usePreviousCycleQuery(
    { sedeId, jornadaId, startDate, modality, cycle },
    isCreating,
  )
  const hasPreviousCycle = isCreating && cycle > 1 && previousCycle != null

  // Reglas 29 y 114: fecha del calendario de cobertura y período del año anterior.
  const { data: context } = usePeriodContextQuery({ sedeId, jornadaId, startDate, modality, cycle })
  const coverageDeadline = context?.coverageDeadline ?? null
  const hasPreviousYear = isCreating && context?.previousYearPeriodId != null
  const copyPreviousYear = useSelector(form.store, (state) => state.values.copyPreviousYear)
  const endDate = useSelector(form.store, (state) => state.values.endDate)

  // Regla 114: la casilla nace en Sí cuando aparece y viaja en No si no aplica.
  useEffect(() => {
    if (!isCreating) return
    if (form.state.values.copyPreviousYear !== hasPreviousYear) {
      form.setFieldValue("copyPreviousYear", hasPreviousYear)
      if (!hasPreviousYear && !form.state.values.generateNextGrades) {
        form.setFieldValue("reservationEnabled", false)
      }
    }
  }, [hasPreviousYear, isCreating, form])

  // Regla 29: al crear, la Fecha límite por defecto es la del calendario publicado
  // o el Fin del período, mientras el usuario no la haya cambiado a mano.
  const defaultDeadline = coverageDeadline ?? endDate
  useEffect(() => {
    if (!isCreating || !defaultDeadline) return
    if (form.getFieldMeta("enrollmentDeadline")?.isDirty) return
    if (form.state.values.enrollmentDeadline === defaultDeadline) return
    form.setFieldValue("enrollmentDeadline", defaultDeadline, { dontUpdateMeta: true })
  }, [isCreating, defaultDeadline, form])

  // Regla 29: aviso al abrir un período Inscripciones o Abierto con otra fecha.
  const statusKey = statusOptions.find((o) => o.id === initialValues.statusId)?.key
  const showCoverageWarning =
    !isCreating &&
    (statusKey === "I" || statusKey === "A") &&
    coverageDeadline != null &&
    !!initialValues.enrollmentDeadline &&
    coverageDeadline !== initialValues.enrollmentDeadline

  // Sin ciclo anterior los switches se ocultan: no deben viajar en Sí.
  useEffect(() => {
    if (hasPreviousCycle) return
    if (form.state.values.generateNextGrades) {
      form.setFieldValue("generateNextGrades", false)
      if (isCreating) form.setFieldValue("reservationEnabled", false)
    }
    if (form.state.values.copyScalesAndCriteria) form.setFieldValue("copyScalesAndCriteria", false)
  }, [hasPreviousCycle, isCreating, form])
  const sedes = sedesParaRegistroNuevo(todasLasSedes, initialValues.sedeId)
  const jornadasDeLaSede = (id: string | number | null | undefined) =>
    todasLasSedes.find((s) => String(s.pk_sede) === String(id))?.jornadas?.map((j) => j.id) ?? null
  const jornadasSede = jornadasDeLaSede(sedeId)
  const jornadas = todasLasJornadas.filter(
    (j) =>
      jornadasSede == null ||
      jornadasSede.includes(j.id) ||
      (String(sedeId) === String(initialValues.sedeId) && j.id === initialValues.jornadaId),
  )

  // UI asistida: el agente lee y rellena estos campos (nunca guarda). Estado
  // y periodo anterior quedan fuera: los calcula el sistema.
  useFormularioTanstackAsistente(form, {
    codigo: "periodo_academico",
    entidad: currentPeriodId,
    bloqueado: readOnly ? "El período está en solo lectura (cerrado o abierto en Ver)." : null,
    campos: [
      { nombre: "startDate", etiqueta: "Inicio del período académico", tipo: "date", obligatorio: true },
      {
        nombre: "endDate",
        etiqueta: "Fin del período académico",
        tipo: "date",
        obligatorio: true,
        soloLectura: lockEndDate,
      },
      { nombre: "enrollmentDeadline", etiqueta: "Fecha límite de matrícula", tipo: "date", obligatorio: true },
      {
        nombre: "sedeId",
        etiqueta: "Sede",
        tipo: "select",
        obligatorio: true,
        opciones: sedes.map((s) => ({ valor: String(s.pk_sede), etiqueta: s.nombre })),
      },
      {
        nombre: "jornadaId",
        etiqueta: "Jornada",
        tipo: "select",
        obligatorio: true,
        opciones: jornadas.map((j) => ({ valor: String(j.id), etiqueta: j.name })),
        aAgente: (v) => (v ? String(v) : ""),
        aModelo: (v) => {
          const id = resolverOpcion(
            jornadas.map((j) => ({ valor: String(j.id), etiqueta: j.name })),
            v,
          )
          return id ? Number(id) : undefined
        },
      },
      {
        nombre: "enrollmentModality",
        etiqueta: "Modalidad de matrícula",
        tipo: "select",
        obligatorio: true,
        opciones: MODALITY_OPTIONS.map((m) => ({ valor: m.value, etiqueta: m.label })),
      },
      {
        nombre: "cycle",
        etiqueta: "Ciclo (1 si la modalidad es anual)",
        tipo: "number",
        obligatorio: true,
        aModelo: (v) => {
          const n = aNumero(v)
          return n != null && Number.isInteger(n) && n >= 1 ? n : undefined
        },
      },
      { nombre: "reservationEnabled", etiqueta: "Habilitar reserva de cupos", tipo: "checkbox" },
    ],
  })

  const isDefaultValue = useSelector(form.store, (state) => state.isDefaultValue)
  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)

  useEffect(() => {
    onDirtyChange?.(!isDefaultValue)
  }, [isDefaultValue, onDirtyChange])

  // El estado lo calcula el sistema con las fechas (Regla 15); al crear se
  // manda "Inscripciones" para que el backend actual lo acepte.
  useEffect(() => {
    if (!isCreating || form.state.values.statusId) return
    const inscripciones = statusOptions.find((o) => o.key === "I")
    if (inscripciones) form.setFieldValue("statusId", inscripciones.id)
  }, [isCreating, statusOptions, form])

  // Al crear, jornada arranca en el predeterminado de Listas valor (si hay).
  const { data: jornadaPredeterminada } = usePredeterminadoQuery("JORNADA")
  useEffect(() => {
    if (!isCreating || !jornadaPredeterminada || form.state.values.jornadaId) return
    form.setFieldValue("jornadaId", jornadaPredeterminada.pk_lista_valor)
  }, [isCreating, jornadaPredeterminada, form])

  const isFormValid = useSelector(
    form.store,
    (state) => academicPeriodFormSchema.safeParse(state.values).success,
  )

  useEffect(() => {
    onValidChange?.(isFormValid)
  }, [isFormValid, onValidChange])

  const lastSavedToken = useRef(savedToken)
  useEffect(() => {
    if (lastSavedToken.current === savedToken) return
    lastSavedToken.current = savedToken
    form.reset(form.state.values)
  }, [form, savedToken])

  return (
    <form
      id={id}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <FormDisabledProvider disabled={readOnly}>
        <FormSection title="Datos generales">
          {showCoverageWarning && (
            <Alert variant="warning" className="mb-5">
              <WarningIcon />
              <AlertDescription>
                {`La entidad territorial publicó su calendario de cobertura para este Año, Modalidad y Ciclo con Fecha límite de matrícula ${formatDate(coverageDeadline)}; este período tiene ${formatDate(initialValues.enrollmentDeadline)}. El calendario no cambia fechas ya definidas: si quiere la de la entidad, corríjala aquí.`}
              </AlertDescription>
            </Alert>
          )}
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <form.AppField name="startDate">
              {(field) => <field.DateField label="Inicio del período académico" required />}
            </form.AppField>

            <form.Subscribe selector={(state) => state.values.startDate}>
              {(startDate) => (
                <form.AppField name="endDate">
                  {(field) => (
                    <field.DateField
                      label="Fin del período académico"
                      required
                      disabled={lockEndDate}
                      description={
                        lockEndDate ? "No se cambia mientras el período está reabierto." : undefined
                      }
                      minDate={
                        startDate ? addDays(parseDateValue(startDate) as Date, 1) : undefined
                      }
                    />
                  )}
                </form.AppField>
              )}
            </form.Subscribe>

            <form.Subscribe selector={(state) => state.values.endDate}>
              {(endDate) => (
                <form.AppField name="enrollmentDeadline">
                  {(field) => (
                    <field.DateField
                      label="Fecha límite de matrícula"
                      required
                      description="Por defecto es el Fin del período académico. Si la adelanta, no se podrá matricular después de esa fecha."
                      maxDate={parseDateValue(endDate)}
                    />
                  )}
                </form.AppField>
              )}
            </form.Subscribe>
          </div>

          <div className="mt-5 grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_7rem]">
            <form.Field name="sedeId">
              {(field) => {
                const isInvalid = isFieldInvalid(field, submissionAttempts)
                return (
                  <Field variant="outlined" data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Sede*</FieldLabel>
                    <ComboboxField
                      disabled={readOnly}
                      value={field.state.value || ""}
                      onValueChange={(value) => {
                        if (!value) return
                        field.handleChange(value)
                        // Una jornada que la sede nueva no ofrece se cambia: por su única jornada o por ninguna.
                        const ofrecidas = jornadasDeLaSede(value)
                        const actual = form.getFieldValue("jornadaId")
                        if (ofrecidas && !ofrecidas.includes(actual)) {
                          form.setFieldValue("jornadaId", ofrecidas.length === 1 ? ofrecidas[0] : 0)
                        }
                      }}
                    >
                      <ComboboxFieldTrigger id={field.name} aria-invalid={isInvalid}>
                        <ComboboxFieldValue>
                          {(value) =>
                            sedes.find((s) => String(s.pk_sede) === value)?.nombre ?? "Seleccionar"
                          }
                        </ComboboxFieldValue>
                      </ComboboxFieldTrigger>
                      <ComboboxFieldContent>
                        <ComboboxGroup>
                          {sedes.map((sede) => (
                            <ComboboxFieldItem
                              key={sede.pk_sede}
                              value={String(sede.pk_sede)}
                              title={sede.nombre}
                            >
                              {sede.nombre}
                            </ComboboxFieldItem>
                          ))}
                        </ComboboxGroup>
                      </ComboboxFieldContent>
                    </ComboboxField>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="jornadaId">
              {(field) => {
                const isInvalid = isFieldInvalid(field, submissionAttempts)
                return (
                  <Field variant="outlined" data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Jornada*</FieldLabel>
                    <ComboboxField
                      disabled={readOnly}
                      value={field.state.value ? String(field.state.value) : ""}
                      onValueChange={(value) => value && field.handleChange(Number(value))}
                    >
                      <ComboboxFieldTrigger id={field.name} aria-invalid={isInvalid}>
                        <ComboboxFieldValue>
                          {(value) =>
                            jornadas.find((j) => String(j.id) === value)?.name ?? "Seleccionar"
                          }
                        </ComboboxFieldValue>
                      </ComboboxFieldTrigger>
                      <ComboboxFieldContent>
                        <ComboboxGroup>
                          {jornadas.map((jornada) => (
                            <ComboboxFieldItem key={jornada.id} value={String(jornada.id)}>
                              {jornada.name}
                            </ComboboxFieldItem>
                          ))}
                        </ComboboxGroup>
                      </ComboboxFieldContent>
                    </ComboboxField>
                    {isInvalid ? (
                      <FieldError errors={field.state.meta.errors} />
                    ) : (
                      <FieldDescription>Jornadas de la sede elegida.</FieldDescription>
                    )}
                  </Field>
                )
              }}
            </form.Field>

            <form.AppField
              name="enrollmentModality"
              listeners={{
                // Con menos ciclos, el ciclo elegido puede quedar fuera de rango.
                onChange: ({ value }) => {
                  if (form.state.values.cycle > getModalityCycles(value)) {
                    form.setFieldValue("cycle", 1)
                  }
                },
              }}
            >
              {(field) => (
                <field.SelectField
                  label="Modalidad de matrícula"
                  required
                  options={MODALITY_OPTIONS}
                />
              )}
            </form.AppField>

            <form.Subscribe selector={(state) => state.values.enrollmentModality}>
              {(modality) => {
                const cycles = getModalityCycles(modality)
                const options = Array.from({ length: cycles }, (_, i) => ({
                  value: i + 1,
                  label: String(i + 1),
                }))
                return (
                  <form.AppField name="cycle">
                    {(field) => (
                      // Con Anual el ciclo siempre es 1.
                      <field.SelectField
                        label="Ciclo"
                        required
                        options={options}
                        disabled={cycles === 1}
                      />
                    )}
                  </form.AppField>
                )
              }}
            </form.Subscribe>
          </div>
        </FormSection>

        {/* Regla 114: solo al crear en una sede que recibió estudiantes por adscripción. */}
        {hasPreviousYear && (
          <FormSection title="Copia del año anterior">
            <form.Field name="copyPreviousYear">
              {(field) => (
                <SwitchRow
                  id={field.name}
                  label="Copiar grados, grupos y cupos del período del año anterior"
                  description="Solo al crear un período de una sede que ha recibido estudiantes por adscripción. Los planes, horarios y asignaciones se configuran de nuevo."
                  checked={field.state.value ?? false}
                  disabled={readOnly}
                  onChange={(checked) => {
                    field.handleChange(checked)
                    if (!checked && !generateNextGrades) form.setFieldValue("reservationEnabled", false)
                  }}
                />
              )}
            </form.Field>
          </FormSection>
        )}

        <FormSection title="Horario de la jornada">
          <JornadaScheduleFields
            form={asScheduleForm(form)}
            blocksLabel="Número de bloques de la jornada"
          />
        </FormSection>

        {/* Regla 96: solo al crear un período que tiene ciclo anterior. */}
        {hasPreviousCycle && (
          <FormSection title="Inicialización desde el ciclo anterior">
            <div className="flex flex-col gap-4">
              <form.Field name="generateNextGrades">
                {(field) => (
                  <SwitchRow
                    id={field.name}
                    label="Generar los grados siguientes del ciclo anterior"
                    description="Crea los grados siguientes con sus grupos y cupos."
                    checked={field.state.value ?? false}
                    disabled={readOnly}
                    onChange={(checked) => {
                      field.handleChange(checked)
                      if (!checked) form.setFieldValue("reservationEnabled", false)
                    }}
                  />
                )}
              </form.Field>
              <form.Field name="copyScalesAndCriteria">
                {(field) => (
                  <SwitchRow
                    id={field.name}
                    label="Copiar escalas y criterios del ciclo anterior"
                    description="Copia también el catálogo de asignaturas y áreas."
                    checked={field.state.value ?? false}
                    disabled={readOnly}
                    onChange={(checked) => field.handleChange(checked)}
                  />
                )}
              </form.Field>
            </div>
          </FormSection>
        )}

        <FormSection title="Reserva de cupos">
          <form.Field name="reservationEnabled">
            {(field) => (
              // Regla 31: al crear no hay grados, salvo que se generen del ciclo anterior o se copien del año anterior.
              <SwitchRow
                id={field.name}
                label="Habilitar reserva de cupos"
                description="Se puede activar cuando el período tenga al menos un grado con grupos y cupos."
                checked={field.state.value}
                disabled={
                  readOnly ||
                  (isCreating && !(hasPreviousCycle && generateNextGrades) && !(hasPreviousYear && copyPreviousYear))
                }
                onChange={(checked) => field.handleChange(checked)}
              />
            )}
          </form.Field>
        </FormSection>
      </FormDisabledProvider>
    </form>
  )
}
