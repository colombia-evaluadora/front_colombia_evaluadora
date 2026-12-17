import { useSelector } from "@tanstack/react-form"

import { useFormDisabled, withForm, toFieldErrors } from "@/lib/forms"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { cn } from "@/lib/utils"

import { useTeachingLevelsQuery } from "@/features/establishment/academic-period/api/query/use-teaching-levels"
import {
  useGradosCatalogQuery,
  useJornadasQuery,
} from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import type { GradeFormInput } from "@/features/establishment/academic-period/api/schema"
import {
  asScheduleForm,
  JornadaScheduleFields,
} from "@/features/establishment/academic-period/components/fields/jornada-schedule-fields"
import { YesNoSwitch } from "@/features/establishment/academic-period/components/fields/yes-no-switch"
import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import {
  describeSchedule,
  type GradeSchedule,
} from "@/features/establishment/academic-period/utils/grade-form"

const SIN_HORARIO: GradeSchedule = { scheduleStartTime: "", scheduleEndTime: "", defaultBlocksCount: null, breaks: [] }

/**
 * Datos del grado (Sección 5.3), los mismos en el modal Nuevo grado y en la pantalla del grado.
 * `enModal`: dos columnas en vez de cuatro.
 */
export const GradeDataFields = withForm({
  defaultValues: {} as GradeFormInput,
  props: { periodSchedule: SIN_HORARIO, enModal: false },
  render: function Render({ form, periodSchedule, enModal }) {
    const readOnly = useFormDisabled()
    const { data: levels = [] } = useTeachingLevelsQuery()
    const { data: gradosCatalog = [] } = useGradosCatalogQuery()
    const { data: jornadas = [] } = useJornadasQuery()
    const values = useSelector(form.store, (s) => ({
      teachingLevelId: s.values.teachingLevelId,
      nombre: s.values.nombre,
      tieneGradoSiguiente: s.values.tieneGradoSiguiente,
      personalizarHorario: s.values.personalizarHorario,
    }))
    const level = levels.find((l) => l.id === values.teachingLevelId)
    // Solo grados del nivel elegido, si el catálogo de niveles trae sus grados.
    const gradeOptions = gradosCatalog
      .filter((o) => !level?.grados?.length || level.grados.includes(o.nombre))
      .map((o) => ({ value: o.valor, label: o.nombre }))

    return (
      <>
        <div className={cn("grid gap-x-4 gap-y-5 sm:grid-cols-2", !enModal && "lg:grid-cols-4")}>
          <form.AppField name="teachingLevelId" listeners={{ onChange: () => form.setFieldValue("nombre", "") }}>
            {(field) => (
              <field.SelectField
                label="Nivel de enseñanza"
                required
                emptyValue={0}
                placeholder="Seleccione"
                options={levels.map((l) => ({ value: l.id, label: l.nombre }))}
              />
            )}
          </form.AppField>
          <form.AppField name="nombre">
            {(field) => (
              <field.SelectField
                label="Nombre"
                required
                placeholder="Seleccione"
                disabled={!values.teachingLevelId}
                options={gradeOptions}
              />
            )}
          </form.AppField>
          <form.Field
            name="tieneGradoSiguiente"
            listeners={{
              // Con No, el grado siguiente y las jornadas quedan vacíos (Reglas 54 y 88).
              onChange: ({ value }) => {
                if (value) return
                form.setFieldValue("gradoSiguiente", "")
                form.setFieldValue("jornadasContinuidad", [])
              },
            }}
          >
            {(field) => (
              <YesNoSwitch
                id={field.name}
                label="Grado siguiente"
                checked={field.state.value}
                onChange={(checked) => field.handleChange(checked)}
              />
            )}
          </form.Field>
          <form.AppField name="gradoSiguiente">
            {(field) => (
              <field.SelectField
                label="Grado siguiente"
                required={values.tieneGradoSiguiente}
                placeholder="Seleccione"
                disabled={!values.tieneGradoSiguiente}
                options={gradosCatalog
                  .filter((o) => o.valor !== values.nombre)
                  .map((o) => ({ value: o.valor, label: o.nombre }))}
              />
            )}
          </form.AppField>

          <form.Field
            name="personalizarHorario"
            listeners={{
              // Al activarlo se precarga con el horario de la jornada (Regla 87).
              onChange: ({ value }) => {
                if (!value) return
                form.setFieldValue("scheduleStartTime", periodSchedule.scheduleStartTime)
                form.setFieldValue("scheduleEndTime", periodSchedule.scheduleEndTime)
                form.setFieldValue("defaultBlocksCount", periodSchedule.defaultBlocksCount)
                form.setFieldValue("breaks", periodSchedule.breaks)
              },
            }}
          >
            {(field) => (
              <YesNoSwitch
                id={field.name}
                label="Horario propio"
                required
                ayuda="Con Sí, el grado tiene su propia hora inicio, hora final, bloques y recesos (p. ej. Transición de 7:00 a 11:30)."
                checked={field.state.value}
                onChange={(checked) => field.handleChange(checked)}
              />
            )}
          </form.Field>
          <form.Field name="jornadasContinuidad">
            {(field) => {
              const invalid = form.state.submissionAttempts > 0 && !field.state.meta.isValid
              return (
                <Field
                  variant="outlined"
                  className={cn("sm:col-span-1", !enModal && "lg:col-span-3")}
                  data-invalid={invalid || undefined}
                >
                  <FieldLabel htmlFor="grade-jornadas">
                    Jornadas de continuidad
                    {values.tieneGradoSiguiente ? <span data-required-mark="">*</span> : null}
                  </FieldLabel>
                  <SubjectsMultiSelect
                    id="grade-jornadas"
                    options={jornadas.map((j) => ({ id: j.id, label: j.name }))}
                    value={field.state.value}
                    onChange={(ids) => field.handleChange(ids)}
                    placeholder={values.tieneGradoSiguiente ? "Seleccione..." : "Sin grado siguiente"}
                    emptyMessage="La sede no tiene jornadas."
                    disabled={!values.tieneGradoSiguiente || readOnly}
                  />
                  {invalid && <FieldError errors={toFieldErrors(field.state.meta.errors)} />}
                </Field>
              )
            }}
          </form.Field>
        </div>

        {values.personalizarHorario ? (
          <div className="mt-5 flex flex-col gap-5">
            <h3 className="text-sm font-bold">Horario del grado</h3>
            <JornadaScheduleFields form={asScheduleForm(form)} blocksLabel="Número de bloques" />
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted-foreground">Horario de la jornada: {describeSchedule(periodSchedule)}.</p>
        )}
      </>
    )
  },
})
