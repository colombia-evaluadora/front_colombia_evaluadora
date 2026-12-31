import type { ReactNode } from "react"

import { SELECT_VACIO } from "@/components/select-opciones"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap, type SelectOption } from "@/lib/catalog-options"
import { toDigitsOnly } from "@/lib/text-input"

interface CampoBase {
  id: string
  label: string
  required?: boolean
  /** Ayuda bajo el control; el error la reemplaza. */
  description?: ReactNode
  error?: string
  disabled?: boolean
  className?: string
}

/** Título de una pestaña; si la plantilla base no deja ajustarla, lleva «Solo lectura» y el porqué en un ⓘ (como Firmas). */
export function TituloPestana({ titulo, queNoSeAjusta, bloqueadaPorBase }: { titulo: string; queNoSeAjusta: string; bloqueadaPorBase: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-base font-bold">
        {bloqueadaPorBase ? (
          <TituloConAyuda titulo={titulo} ayuda={`La plantilla base no permite ajustar ${queNoSeAjusta} de este documento.`} />
        ) : (
          titulo
        )}
      </h2>
      {bloqueadaPorBase && (
        <Badge variant="soft" color="neutral">
          Solo lectura
        </Badge>
      )}
    </div>
  )
}

function Marco({ id, label, required, description, error, disabled, className, children }: CampoBase & { children: ReactNode }) {
  return (
    <Field variant="outlined" className={className} data-invalid={Boolean(error)} data-disabled={disabled || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && "*"}
      </FieldLabel>
      {children}
      {error ? <FieldError>{error}</FieldError> : typeof description === "string" ? <FieldDescription>{description}</FieldDescription> : description}
    </Field>
  )
}

/** Entero como texto (lo que se teclea) o texto libre, con el label flotante y la ayuda o el error debajo, como los campos del formulario. */
export function CampoEntrada({
  value,
  onChange,
  placeholder,
  entero = false,
  numerico = false,
  maxDigits,
  ...base
}: CampoBase & {
  value: string
  onChange: (valor: string) => void
  placeholder?: string
  /** Descarta lo que no sea dígito. */
  entero?: boolean
  /** Teclado numérico sin descartar nada: lo que no sea un entero se avisa. */
  numerico?: boolean
  maxDigits?: number
}) {
  return (
    <Marco {...base}>
      <Input
        id={base.id}
        type="text"
        inputMode={entero || numerico ? "numeric" : undefined}
        autoComplete="off"
        placeholder={placeholder}
        disabled={base.disabled}
        value={value}
        aria-invalid={Boolean(base.error)}
        onChange={(e) => onChange(entero ? toDigitsOnly(e.target.value, maxDigits) : e.target.value)}
      />
    </Marco>
  )
}

/** Texto de una línea con límite: el contador «n / máx» va dentro del campo, a la derecha. */
export function CampoTextoContador({
  value,
  onChange,
  max,
  placeholder,
  ...base
}: CampoBase & { value: string; onChange: (valor: string) => void; max: number; placeholder?: string }) {
  return (
    <Marco {...base}>
      <div className="relative">
        <Input
          id={base.id}
          type="text"
          autoComplete="off"
          className="pr-20"
          maxLength={max}
          placeholder={placeholder}
          disabled={base.disabled}
          value={value}
          aria-invalid={Boolean(base.error)}
          onChange={(e) => onChange(e.target.value)}
        />
        <CharacterCounter value={value} max={max} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
      </div>
    </Marco>
  )
}

/** Selector de una lista; el valor vacío muestra el placeholder. */
export function CampoLista({
  value,
  onChange,
  options,
  placeholder = "Seleccione",
  ...base
}: CampoBase & { value: string; onChange: (valor: string) => void; options: SelectOption<string>[]; placeholder?: string }) {
  const items = { [SELECT_VACIO]: placeholder, ...toSelectItemsMap(options) }
  return (
    <Marco {...base}>
      <Select
        items={items}
        value={value || SELECT_VACIO}
        disabled={base.disabled}
        onValueChange={(siguiente) => {
          if (siguiente != null && siguiente !== SELECT_VACIO) onChange(siguiente)
        }}
      >
        <SelectTrigger id={base.id} aria-invalid={Boolean(base.error)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value} title={o.label}>
                {o.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Marco>
  )
}
