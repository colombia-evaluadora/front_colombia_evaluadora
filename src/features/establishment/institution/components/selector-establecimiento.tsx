import { Field, FieldLabel } from "@/components/ui/field"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { establishmentsRoute } from "@/router"

import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"

/**
 * Establecimiento que consulta el Superadministrador en Orientaciones y Vínculos de participación (informe,
 * 2.3 y 2.4). Vive en la URL (`ee`) y lo comparten las dos pestañas: se elige una sola vez.
 */
export function SelectorEstablecimiento({ id }: { id: string }) {
  const search = establishmentsRoute.useSearch()
  const navigate = establishmentsRoute.useNavigate()
  const { data: establecimientos = [] } = useEstablishmentsOptionsQuery()
  const items = establecimientos.map((e) => ({ value: String(e.id), label: e.name }))

  return (
    <Field orientation="vertical" variant="outlined" className="w-full gap-2 sm:w-72">
      <FieldLabel htmlFor={id}>Establecimiento</FieldLabel>
      <ComboboxField
        items={toSelectItemsMap(items)}
        value={search.ee != null ? String(search.ee) : ""}
        onValueChange={(value) =>
          navigate({
            search: (prev) => ({ ...prev, ee: value ? Number(value) : undefined, page: 0 }),
            replace: true,
          })
        }
      >
        <ComboboxFieldTrigger id={id} size="sm" className="w-full">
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
