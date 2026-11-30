import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  TYPING_REASONS,
} from "@/components/ui/combobox"
import { ChipsSeleccion } from "@/components/chips-seleccion"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"

import { useCasosComiteQuery } from "@/features/gestion-estudiantil/convivencia/api/query/use-comite-query"
import { useBusquedaDiferida } from "@/features/gestion-estudiantil/convivencia/hooks/use-comite-busqueda"
import type { CasoElegido } from "@/features/gestion-estudiantil/convivencia/hooks/use-convocatoria-form"

interface Props {
  id: string
  comite: number
  value: CasoElegido[]
  onChange: (casos: CasoElegido[]) => void
}

/** Casos a tratar (multiselección con chips, búsqueda en el servidor): solo casos que el Comité puede tratar. */
export function CampoCasosConvocatoria({ id, comite, value, onChange }: Props) {
  const { setTexto, busqueda } = useBusquedaDiferida()
  const casos = useCasosComiteQuery(comite, busqueda)
  const filas = casos.data ?? []
  const etiqueta = (c: (typeof filas)[number]) => `Caso ${c.numero} · ${c.tipo_nombre}${c.estudiantes ? ` · ${c.estudiantes}` : ""}`
  const vacio = "Buscar caso por número o estudiante"
  const ids = value.map((c) => c.id)

  const elegir = (nuevos: number[] | null) => {
    const lista = nuevos ?? []
    onChange(
      lista.map((n) => {
        const previo = value.find((c) => c.id === n)
        if (previo) return previo
        const fila = filas.find((c) => c.fk_caso === n)
        return { id: n, label: fila ? etiqueta(fila) : `Caso ${n}` }
      }),
    )
  }

  return (
    <Field orientation="vertical" variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>Casos a tratar</FieldLabel>
      <ComboboxField<number, true>
        multiple
        value={ids}
        onValueChange={elegir}
        // Solo lo tecleado busca: al elegir, Base UI reporta el id como texto.
        onInputValueChange={(texto, d) => setTexto(TYPING_REASONS.has(d.reason) ? texto : "")}
      >
        <ComboboxFieldTrigger id={id} className="w-full">
          <ComboboxFieldValue placeholder={vacio}>
            {(elegidos: number[]) =>
              elegidos.length === 0 ? (
                vacio
              ) : (
                <ChipsSeleccion
                  elementos={elegidos.map((n) => ({ id: n, label: value.find((c) => c.id === n)?.label ?? `Caso ${n}` }))}
                  onQuitar={(n) => onChange(value.filter((c) => c.id !== n))}
                />
              )
            }
          </ComboboxFieldValue>
        </ComboboxFieldTrigger>
        <ComboboxFieldContent>
          {filas.map((c) => (
            <ComboboxFieldItem key={c.fk_caso} value={c.fk_caso} title={etiqueta(c)}>
              {etiqueta(c)}
            </ComboboxFieldItem>
          ))}
        </ComboboxFieldContent>
      </ComboboxField>
      <FieldDescription>Opcional. Casos no cerrados con estudiantes matriculados en el período.</FieldDescription>
    </Field>
  )
}
