import { useQuery } from "@tanstack/react-query"
import { useStore } from "@tanstack/react-form"

import { MarcoOpciones } from "@/components/marco-opciones"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { isFieldInvalid, toFieldErrors, useFieldContext, useFormDisabled } from "@/lib/forms"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { YesNoUnknown } from "@/features/establishment/campuses/api/types/campus"
import { EXCLUSIVE_VALUES, toggleExclusive } from "@/features/establishment/campuses/lib/conditions"

/** Estado del campo actual, como los campos registrados de `@/lib/forms`. */
function useConditionField<TValue>() {
  const field = useFieldContext<TValue>()
  const state = useStore(field.store, (s) => s)
  const submissionAttempts = useStore(field.form.store, (s) => s.submissionAttempts)
  const disabled = useFormDisabled()
  return {
    field,
    value: state.value as TValue,
    invalid: isFieldInvalid({ state }, submissionAttempts),
    errors: toFieldErrors(state.meta.errors),
    disabled,
  }
}

/**
 * Sí / No de condiciones y TIC: el interruptor de las reglas de UI (CLAUDE.md §13) en su `MarcoOpciones`.
 * Sin tocar cuenta como No (al guardar se manda No); `null` solo llega de sedes guardadas sin responder.
 */
export function YesNoUnknownField({ label }: { label: string }) {
  const { field, value, disabled } = useConditionField<YesNoUnknown>()
  const id = `campus-${field.name.replace(/\W+/g, "-")}`
  const marcoId = `${id}-marco`
  return (
    <MarcoOpciones id={marcoId} label={label}>
      <label
        htmlFor={id}
        className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed"
      >
        <Switch
          round
          id={id}
          aria-labelledby={`${marcoId}-label`}
          checked={value === true}
          disabled={disabled}
          onCheckedChange={(checked) => {
            field.handleChange(checked)
            field.handleBlur()
          }}
        />
        <span>{value === true ? "Sí" : "No"}</span>
      </label>
    </MarcoOpciones>
  )
}

/**
 * Casillas de una lista de valores (Anexo A) dentro de su `MarcoOpciones`. Si la lista tiene «No aplica», no se
 * combina con las demás: marcarlo deja solo ese y marcar otra lo quita.
 */
export function ListChecksField({
  label,
  categoria,
  description,
  allowed,
}: {
  label: string
  categoria: string
  description?: string
  /** Opciones que aplican hoy según otras respuestas (p. ej. «Página web»); las demás no se muestran. */
  allowed?: (code: string) => boolean
}) {
  const { field, value, invalid, errors, disabled } = useConditionField<number[]>()
  const { data: opciones = [] } = useQuery({
    ...selectCategoryQueryOptions(categoria),
    select: (rows) => rows.map((r) => ({ id: r.pk_lista_valor, nombre: r.nombre, valor: r.valor })),
  })
  const visibles = allowed ? opciones.filter((o) => allowed(o.valor)) : opciones
  const marcados = new Set(value ?? [])
  const orden = opciones.map((o) => o.id)
  const exclusivo = opciones.find((o) => EXCLUSIVE_VALUES.includes(o.valor))?.id ?? null
  const marcoId = `campus-${field.name.replace(/\W+/g, "-")}`
  return (
    <MarcoOpciones
      id={marcoId}
      label={label}
      error={invalid ? errors[0]?.message : undefined}
      descripcion={description}
    >
      {visibles.map((o) => {
        const id = `${marcoId}-${o.id}`
        return (
          <label
            key={o.id}
            htmlFor={id}
            className="flex items-center gap-2 text-sm has-disabled:opacity-60"
          >
            <Checkbox
              id={id}
              checked={marcados.has(o.id)}
              disabled={disabled}
              onCheckedChange={(checked) => {
                field.handleChange(
                  toggleExclusive(value ?? [], o.id, checked === true, orden, exclusivo),
                )
                field.handleBlur()
              }}
            />
            {o.nombre}
          </label>
        )
      })}
    </MarcoOpciones>
  )
}
