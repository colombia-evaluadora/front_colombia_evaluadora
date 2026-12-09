import { MarcoOpciones } from "@/components/marco-opciones"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useStore } from "@tanstack/react-form"
import { isFieldInvalid, toFieldErrors } from "@/lib/forms"
import { useFieldContext } from "@/lib/forms/form-context"

import type { AplicacionAdaptacionOption } from "@/features/planeador/api/query/catalogos-lista-valor"

export function CampoSoloLectura({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input id={id} value={value} readOnly disabled className="pr-9" />
        <LockIcon
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        />
      </div>
    </Field>
  )
}

interface CampoAplicacionProps {
  opciones: AplicacionAdaptacionOption[]
  disabled?: boolean
  /** Texto de «Valor anterior» al corregir. */
  valorAnterior?: string | null
}

/** Opción única de `APLICACION_ADAPTACION`; el valor del form es el `pk_lista_valor` (0 = sin elegir). */
export function CampoAplicacion({ opciones, disabled, valorAnterior }: CampoAplicacionProps) {
  const field = useFieldContext<number>()
  const state = useStore(field.store, (s) => s)
  const submissionAttempts = useStore(field.form.store, (s) => s.submissionAttempts)
  const invalido = isFieldInvalid({ state }, submissionAttempts)
  const errores = toFieldErrors(state.meta.errors)
  const valor = state.value

  return (
    <div className="flex flex-col gap-1">
      <MarcoOpciones id="aplicacion" label="Aplicación" required invalido={invalido}>
        <RadioGroup
          value={valor ? String(valor) : null}
          onValueChange={(siguiente) => {
            field.handleChange(Number(siguiente))
            field.handleBlur()
          }}
          disabled={disabled}
        >
          {opciones.map((opcion) => (
            <label key={opcion.id} className="flex cursor-pointer items-center gap-2 text-sm">
              <RadioGroupItem value={String(opcion.id)} aria-invalid={invalido} />
              {opcion.nombre}
            </label>
          ))}
        </RadioGroup>
      </MarcoOpciones>
      {invalido ? (
        <Field data-invalid>
          <FieldError errors={errores} />
        </Field>
      ) : (
        valorAnterior && <FieldDescription>Valor anterior: {valorAnterior}</FieldDescription>
      )}
    </div>
  )
}
