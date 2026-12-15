import { DatePicker } from "@/components/date-picker"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { parseDateValue, formatDateValue } from "@/lib/date-value"
import { toPositiveDigitsInput } from "@/lib/text-input"
import { errorDeUrlHttps, URL_HTTPS_MAX } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/url-https"
import { deConArticulo } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { esActividadConCuestionario } from "@/features/planeador/lib/adaptacion-cuestionario"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { EsqueletoCampos } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/esqueleto-campos"
import { SelectorMultiple } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/selector-multiple"
import { useProgramacionForm } from "@/features/planeador/components/forms/form-editar-actividad/bloque-4-programacion/hooks/use-programacion-form"
import { DURACION_MAX, semanaDe } from "@/features/planeador/components/forms/form-editar-actividad/bloque-4-programacion/lib/semana-cronograma"
import { ERROR_OBLIGATORIO } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"


/** Códigos de ESPACIO_INTERACCION que cambian lo que pide el formulario (los `pk` no son estables). */
const ESPACIO_INTERNO = "INTERNO"
const ESPACIO_EXTERNO = "EXTERNO"

const MENSAJE_ESPACIO_CON_PARTICIPACIONES = "No se puede cambiar el espacio porque ya tiene participaciones."

const comoErrores = (errores: unknown[]) => errores.filter(Boolean).map((m) => ({ message: String(m) }))

/**
 * Bloque 4 · Programación (FRM.1, 1a, 1b, 6, 6a): fechas solo en días hábiles, duración con su unidad,
 * modalidad, semana del cronograma calculada y espacio de interacción. Las listas salen de la
 * configuración (TLISTA_VALOR); el dominio del enlace externo y las participaciones del espacio los
 * decide el back y su mensaje se muestra tal cual.
 */
export function ProgramacionSection({
  form,
  disabled,
}: {
  form: FormActividad
  disabled: boolean
}) {
  const {
    rotulos,
    fechaInicio,
    grupoId,
    asignaturaId,
    programacion,
    isPending,
    listas,
    rangosBloqueados,
    avisoCerrados,
    submissionAttempts,
    calendarioInicio,
    semanaMin,
    semanaMax,
    espacioElegido,
    herramientasOpcionales,
    duracionMax,
    espacioBloqueado,
  } = useProgramacionForm(form, disabled)
  const requerido = (value: string) => (value ? undefined : "Este campo es obligatorio.")

  // Se pinta la forma de los campos mientras llega la configuración (listas, topes y días inhábiles).
  if (grupoId != null && asignaturaId != null && isPending) return <EsqueletoCampos columnas={5} />

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-[repeat(2,minmax(0,1fr))_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.3fr)]">
        <form.Field name="fechaInicio" validators={{ onChange: ({ value }) => requerido(value) }}>
          {(field) => {
            const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
            return (
              <Field variant="outlined" data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Fecha de inicio *</FieldLabel>
                <DatePicker
                  mode="date"
                  id={field.name}
                  value={parseDateValue(field.state.value)}
                  onChange={(date) => {
                    const nueva = formatDateValue(date)
                    field.handleChange(nueva)
                    field.handleBlur()
                    // La semana se propone con la de la fecha de inicio si no hay una elegida o ya no cabe.
                    const semana = semanaDe(nueva, calendarioInicio)
                    const actual = Number(form.getFieldValue("semana"))
                    if (semana != null && (!actual || actual < semana)) form.setFieldValue("semana", String(semana))
                  }}
                  minDate={programacion?.fechaInicio.min ?? undefined}
                  maxDate={programacion?.fechaInicio.max ?? undefined}
                  enabledDaysOfWeek={programacion?.fechaInicio.diasHabiles ?? undefined}
                  disabledRanges={rangosBloqueados}
                  disabled={disabled}
                  aria-invalid={isInvalid}
                />
                {isInvalid ? (
                  <FieldError errors={comoErrores(field.state.meta.errors)} />
                ) : (
                  <FieldDescription>Solo días hábiles del Calendario Académico.</FieldDescription>
                )}
                {avisoCerrados && <FieldDescription>{avisoCerrados}</FieldDescription>}
              </Field>
            )
          }}
        </form.Field>

        <form.Field
          name="fechaCierre"
          validators={{
            // `onChangeListenTo` revalida el cierre cuando cambia el inicio.
            onChangeListenTo: ["fechaInicio"],
            onChange: ({ value, fieldApi }) => {
              const faltante = requerido(value)
              if (faltante) return faltante
              const inicio = fieldApi.form.getFieldValue("fechaInicio")
              if (inicio && value < inicio) return "La fecha de cierre no puede ser anterior a la fecha de inicio."
              return undefined
            },
          }}
        >
          {(field) => {
            const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
            return (
              <Field variant="outlined" data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Fecha de cierre *</FieldLabel>
                <DatePicker
                  mode="date"
                  id={field.name}
                  value={parseDateValue(field.state.value)}
                  onChange={(date) => {
                    field.handleChange(formatDateValue(date))
                    field.handleBlur()
                  }}
                  // La fecha de inicio elegida manda sobre el mínimo del backend (cierre >= inicio).
                  minDate={parseDateValue(fechaInicio) ?? programacion?.fechaCierre.min ?? undefined}
                  maxDate={programacion?.fechaCierre.max ?? undefined}
                  enabledDaysOfWeek={programacion?.fechaCierre.diasHabiles ?? undefined}
                  disabledRanges={rangosBloqueados}
                  disabled={disabled}
                  aria-invalid={isInvalid}
                />
                {isInvalid ? (
                  <FieldError errors={comoErrores(field.state.meta.errors)} />
                ) : (
                  <FieldDescription>Solo días hábiles; los inhábiles están deshabilitados.</FieldDescription>
                )}
              </Field>
            )
          }}
        </form.Field>

        <div className="flex items-start gap-2 sm:col-span-2 xl:col-span-1">
          <form.Field
            name="duracionEstimada"
            validators={{
              onChange: ({ value }) => {
                if (!value) return undefined
                const n = Number(value)
                return n >= 1 && n <= duracionMax ? undefined : `La duración va de 1 a ${duracionMax}.`
              },
            }}
          >
            {(field) => {
              const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
              return (
                <Field variant="outlined" className="min-w-36 flex-1" data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Duración estimada</FieldLabel>
                  {/* `type="text"` + `inputMode="numeric"`: un `number` acepta `1e5`; el cero no vale. */}
                  <Input
                    id={field.name}
                    inputMode="numeric"
                    placeholder="Ej: 2"
                    maxLength={String(DURACION_MAX).length}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(toPositiveDigitsInput(e.target.value, String(DURACION_MAX).length))}
                    onBlur={field.handleBlur}
                    disabled={disabled}
                    aria-invalid={isInvalid}
                  />
                  {isInvalid && <FieldError errors={comoErrores(field.state.meta.errors)} />}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="unidadDuracionId">
            {(field) => (
              <Field variant="outlined" className="min-w-28 flex-1">
                <FieldLabel htmlFor={field.name}>Unidad</FieldLabel>
                <Select
                  value={field.state.value != null ? String(field.state.value) : ""}
                  onValueChange={(v) => v && field.handleChange(Number(v))}
                  disabled={disabled || (listas?.unidadesDuracion.length ?? 0) === 0}
                >
                  <SelectTrigger id={field.name}>
                    <SelectValue placeholder="Seleccione">
                      {(v) => listas?.unidadesDuracion.find((u) => String(u.id) === v)?.nombre ?? "Seleccione"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(listas?.unidadesDuracion ?? []).map((u) => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        {u.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
        </div>

        <form.Field name="modalidad" validators={{ onChange: ({ value }) => requerido(value) }}>
          {(field) => {
            const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
            return (
              <Field variant="outlined" data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Modalidad *</FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => value && field.handleChange(value as Actividad["modalidad"])}
                  disabled={disabled || (listas?.modalidades.length ?? 0) === 0}
                >
                  <SelectTrigger id={field.name} aria-invalid={isInvalid}>
                    <SelectValue placeholder="Seleccione">{(value) => (value as string) || "Seleccione"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(listas?.modalidades ?? []).map((m) => (
                      <SelectItem key={m.id} value={m.nombre}>
                        {m.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isInvalid && <FieldError errors={comoErrores(field.state.meta.errors)} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field
          name="semana"
          validators={{
            onChangeListenTo: ["fechaInicio", "fechaCierre"],
            onChange: ({ value }) => {
              if (!value) return "Este campo es obligatorio."
              const n = Number(value)
              if ((semanaMin != null && n < semanaMin) || (semanaMax != null && n > semanaMax)) {
                return `La semana debe estar entre ${semanaMin ?? "…"} y ${semanaMax ?? "…"}.`
              }
              return undefined
            },
          }}
        >
          {(field) => {
            const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
            return (
              <Field variant="outlined" data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Semana del cronograma *</FieldLabel>
                <Input placeholder="Agregar"
                  id={field.name}
                  inputMode="numeric"
                  maxLength={3}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(toPositiveDigitsInput(e.target.value, 3))}
                  onBlur={field.handleBlur}
                  disabled={disabled}
                  aria-invalid={isInvalid}
                />
                {isInvalid ? (
                  <FieldError errors={comoErrores(field.state.meta.errors)} />
                ) : (
                  semanaMin != null &&
                  semanaMax != null && (
                    <FieldDescription>{`Calculada; rango permitido: ${semanaMin} a ${semanaMax}.`}</FieldDescription>
                  )
                )}
              </Field>
            )
          }}
        </form.Field>
      </div>

      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <form.Field name="espacioInteraccionId">
          {(field) => (
            <Field variant="outlined" data-invalid={espacioBloqueado}>
              <FieldLabel htmlFor={field.name}>
                <TituloConAyuda
                  titulo="Espacio de interacción"
                  ayuda={`Espacio de Comunicaciones donde el docente y los estudiantes participan ${deConArticulo(rotulos.actividad)}.`}
                />
              </FieldLabel>
              <Select
                value={field.state.value != null ? String(field.state.value) : ""}
                onValueChange={(v) => {
                  if (!v) return
                  const elegido = listas?.espaciosInteraccion.find((e) => String(e.id) === v)
                  field.handleChange(Number(v))
                  // Lo que no corresponde al espacio nuevo se limpia: el back rechaza enlace o herramientas ajenos.
                  if (elegido?.valor !== ESPACIO_EXTERNO) form.setFieldValue("urlEspacioExterno", "")
                  if (elegido?.valor !== ESPACIO_INTERNO) form.setFieldValue("herramientasEspacio", [])
                }}
                disabled={disabled || espacioBloqueado || (listas?.espaciosInteraccion.length ?? 0) === 0}
              >
                <SelectTrigger id={field.name} aria-invalid={espacioBloqueado || undefined}>
                  <SelectValue placeholder="Seleccione">
                    {(v) => listas?.espaciosInteraccion.find((e) => String(e.id) === v)?.nombre ?? "Seleccione"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(listas?.espaciosInteraccion ?? []).map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>
                      {e.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {espacioBloqueado ? (
                <FieldError errors={[{ message: MENSAJE_ESPACIO_CON_PARTICIPACIONES }]} />
              ) : (
                <FieldDescription>Por defecto, Sin espacio.</FieldDescription>
              )}
            </Field>
          )}
        </form.Field>

        {espacioElegido?.valor === ESPACIO_INTERNO && (
          <form.Field
            name="herramientasEspacio"
            validators={{
              onChangeListenTo: ["instrumento", "esEvaluativa"],
              onChange: ({ value, fieldApi }) =>
                (value ?? []).length > 0 || esActividadConCuestionario(fieldApi.form.state.values) ? undefined : "Este campo es obligatorio.",
            }}
          >
            {(field) => {
              const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
              return (
                <Field variant="outlined" data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Herramientas del espacio{herramientasOpcionales ? "" : " *"}</FieldLabel>
                  <SelectorMultiple
                    id={field.name}
                    etiqueta="Herramientas del espacio"
                    opciones={(listas?.herramientasEspacio ?? []).map((h) => ({ id: h.valor, label: h.nombre }))}
                    valor={field.state.value ?? []}
                    onChange={(ids) => {
                      field.handleChange(ids)
                      field.handleBlur()
                    }}
                    disabled={disabled}
                    invalid={isInvalid}
                  />
                  {isInvalid ? (
                    <FieldError errors={ERROR_OBLIGATORIO} />
                  ) : (
                    <FieldDescription>
                      Obligatoria con Espacio interno, salvo que exista solo para el Cuestionario en línea.
                    </FieldDescription>
                  )}
                </Field>
              )
            }}
          </form.Field>
        )}

        {espacioElegido?.valor === ESPACIO_EXTERNO && (
          <form.Field
            name="urlEspacioExterno"
            validators={{ onChange: ({ value }) => errorDeUrlHttps(value ?? "") }}
          >
            {(field) => {
              const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
              return (
                <Field variant="outlined" data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Enlace del espacio *</FieldLabel>
                  <Input
                    id={field.name}
                    type="url"
                    placeholder="https://"
                    maxLength={URL_HTTPS_MAX}
                    value={field.state.value ?? ""}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    disabled={disabled}
                    aria-invalid={isInvalid}
                  />
                  {isInvalid ? (
                    <FieldError errors={comoErrores(field.state.meta.errors)} />
                  ) : (
                    <FieldDescription>Enlace https de una plataforma de videollamada permitida.</FieldDescription>
                  )}
                </Field>
              )
            }}
          </form.Field>
        )}
      </div>
    </div>
  )
}
