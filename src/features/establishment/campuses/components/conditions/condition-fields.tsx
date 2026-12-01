import { useQuery } from "@tanstack/react-query"
import { useStore } from "@tanstack/react-form"

import { MarcoOpciones } from "@/components/marco-opciones"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { XIcon } from "@/components/ui/icons"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { isFieldInvalid, toFieldErrors, useFieldContext, useFormDisabled } from "@/lib/forms"
import { cn } from "@/lib/utils"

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
 * Sí / No con «Sin información» (informe 3.1: sin valor predeterminado, vacío = Sin información). Es el
 * interruptor de las reglas de UI (CLAUDE.md §13) en su `MarcoOpciones`, pero mientras no se toque dice «Sin
 * información» en lugar de «No»; la «×» lo vuelve a dejar sin responder.
 */
export function YesNoUnknownField({ label }: { label: string }) {
  const { field, value, disabled } = useConditionField<YesNoUnknown>()
  const id = `campus-${field.name.replace(/\W+/g, "-")}`
  const marcoId = `${id}-marco`
  const texto = value === true ? "Sí" : value === false ? "No" : "Sin información"
  return (
    <MarcoOpciones id={marcoId} label={label} contentClassName="relative pr-12">
      <label
        htmlFor={id}
        className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60"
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
        <span className={cn(value == null && "text-muted-foreground")}>{texto}</span>
      </label>
      {value != null && !disabled ? (
        // Fuera del flujo: el botón no agranda el marco de 40 px de alto.
        <div
          className={cn("absolute top-1/2 right-1 -translate-y-1/2", ACTIONS_BUTTON_HOVER_CLASS)}
        >
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  aria-label={`Dejar ${label} sin información`}
                  onClick={() => {
                    field.handleChange(null)
                    field.handleBlur()
                  }}
                />
              }
            >
              <XIcon />
            </TooltipTrigger>
            <TooltipContent>Dejar sin información</TooltipContent>
          </Tooltip>
        </div>
      ) : null}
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
