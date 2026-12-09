import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ERROR_OBLIGATORIO } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"

/** «Nombre de plantilla» de una adaptación con versión modificada (archivo o enlace). */
export function CampoNombrePlantilla({
  value,
  invalid,
  disabled,
  onChange,
  onBlur,
}: {
  value: string
  invalid: boolean
  disabled: boolean
  onChange: (value: string) => void
  onBlur: () => void
}) {
  return (
    <Field variant="outlined" data-invalid={invalid}>
      <FieldLabel>Nombre de plantilla *</FieldLabel>
      <Input
        maxLength={100}
        placeholder="Nombre con el que se identifica la plantilla…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={invalid}
        disabled={disabled}
      />
      <CharacterCounter value={value} max={100} />
      {invalid ? <FieldError errors={ERROR_OBLIGATORIO} /> : <FieldDescription>Con este nombre queda en su Biblioteca.</FieldDescription>}
    </Field>
  )
}
