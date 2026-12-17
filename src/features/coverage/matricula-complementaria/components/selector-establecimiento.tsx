import { Field, FieldLabel } from "@/components/ui/field"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { toSelectItemsMap } from "@/lib/catalog-options"

import {
  setEstablecimientoComplementaria,
  useEstablecimientoComplementaria,
} from "@/features/coverage/matricula-complementaria/api/establecimiento"

/** Solo para quien gestiona varios establecimientos: con uno, el back usa ese. */
export function SelectorEstablecimientoComplementaria() {
  const { id, opciones, varios } = useEstablecimientoComplementaria()
  if (!varios) return null
  const items = opciones.map((e) => ({ value: String(e.id), label: e.name }))

  return (
    <Field orientation="vertical" variant="outlined" className="w-full gap-2 sm:w-72">
      <FieldLabel htmlFor="complementaria-establecimiento">Establecimiento</FieldLabel>
      <ComboboxField
        items={toSelectItemsMap(items)}
        value={id != null ? String(id) : ""}
        onValueChange={(value) => setEstablecimientoComplementaria(value ? Number(value) : undefined)}
      >
        <ComboboxFieldTrigger id="complementaria-establecimiento" size="sm" className="w-full">
          <ComboboxFieldValue placeholder="Seleccione" />
        </ComboboxFieldTrigger>
        <ComboboxFieldContent>
          {items.map((item) => (
            <ComboboxFieldItem key={item.value} value={item.value} title={item.label}>
              {item.label}
            </ComboboxFieldItem>
          ))}
        </ComboboxFieldContent>
      </ComboboxField>
    </Field>
  )
}
