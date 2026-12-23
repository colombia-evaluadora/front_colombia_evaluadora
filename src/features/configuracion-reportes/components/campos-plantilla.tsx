import type { ReactNode } from "react"

import { MarcoOpciones } from "@/components/marco-opciones"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import type { SelectOption } from "@/lib/catalog-options"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"

interface CampoBase {
  id: string
  label: string
  required?: boolean
  /** Texto emergente del ⓘ junto al label. */
  ayuda?: string
  /** Ayuda bajo el control; el error la reemplaza. */
  descripcion?: ReactNode
  error?: string
  disabled?: boolean
  className?: string
}

/** Con ⓘ, el `*` va pegado al texto: después del ícono saltaría de línea. */
const etiqueta = ({ label, ayuda, required }: Pick<CampoBase, "label" | "ayuda" | "required">) =>
  ayuda
    ? {
        label: (
          <TituloConAyuda titulo={label} ayuda={ayuda}>
            <span>
              {label}
              {required && <span data-required-mark="">*</span>}
            </span>
          </TituloConAyuda>
        ),
      }
    : { label, required }

/** Pregunta de Sí o No: interruptor en su recuadro, con «Sí» o «No» al lado. */
export function CampoInterruptor({
  valor,
  onChange,
  id,
  label,
  ayuda,
  required,
  disabled,
  ...marco
}: CampoBase & { valor: boolean; onChange: (valor: boolean) => void }) {
  return (
    <MarcoOpciones id={id} {...etiqueta({ label, ayuda, required })} {...marco}>
      <Switch id={`${id}-control`} aria-labelledby={`${id}-label`} checked={valor} disabled={disabled} onCheckedChange={onChange} />
      <span>{valor ? "Sí" : "No"}</span>
    </MarcoOpciones>
  )
}

/** Opción única con las opciones a la vista, en su recuadro. */
export function CampoRadios<T extends string>({
  valor,
  onChange,
  opciones,
  id,
  label,
  ayuda,
  required,
  disabled,
  ...marco
}: CampoBase & { valor: T; onChange: (valor: T) => void; opciones: readonly SelectOption<T>[] }) {
  return (
    <MarcoOpciones id={id} {...etiqueta({ label, ayuda, required })} {...marco}>
      <RadioGroup aria-labelledby={`${id}-label`} value={valor} disabled={disabled} onValueChange={(v) => onChange(v as T)}>
        {opciones.map((o) => (
          <label key={o.value} htmlFor={`${id}-${o.value}`} className="flex cursor-pointer items-center gap-2">
            <RadioGroupItem id={`${id}-${o.value}`} value={o.value} />
            {o.label}
          </label>
        ))}
      </RadioGroup>
    </MarcoOpciones>
  )
}

/** Selección múltiple: lo elegido como chips con su «×». */
export function CampoMultiple<T extends string | number>({
  id,
  label,
  required,
  descripcion,
  error,
  disabled,
  className,
  valor,
  onChange,
  opciones,
}: Omit<CampoBase, "ayuda"> & { valor: T[]; onChange: (valor: T[]) => void; opciones: readonly SelectOption<T>[] }) {
  return (
    <Field variant="outlined" className={className} data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && "*"}
      </FieldLabel>
      <SubjectsMultiSelect
        id={id}
        options={opciones.map((o) => ({ id: o.value, label: o.label }))}
        value={valor}
        onChange={onChange}
        placeholder="Seleccione"
        emptyMessage="No hay opciones."
        disabled={disabled}
      />
      {error ? <FieldError>{error}</FieldError> : descripcion ? <FieldDescription>{descripcion}</FieldDescription> : null}
    </Field>
  )
}

/** Título de un grupo de campos con su línea, como «Formato del documento» del prototipo. */
export function TituloGrupo({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <h2 className="shrink-0 text-base font-bold">{children}</h2>
      <hr className="flex-1 border-border" />
    </div>
  )
}
