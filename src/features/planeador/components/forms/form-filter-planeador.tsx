import { useState } from "react"
import { useForm } from "@tanstack/react-form"

import { Field, FieldLabel } from "@/components/ui/field"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
} from "@/components/ui/combobox"

import {
  planeadorFiltersFormSchema,
  type PlaneadorFiltersFormInput,
  type PlaneadorFiltersFormValues,
} from "@/features/planeador/api/schema"
import type { CamposFiltroActividadProps } from "@/features/planeador/components/search/campos-filtro-actividad"
import { ESTADO_OPTIONS } from "@/features/planeador/api/ui-mappings"
import {
  FiltroSecuenciasFields,
  type OpcionesFiltroSecuencia,
} from "@/features/planeador/components/forms/filtro-secuencias-fields"
import type { FiltrosSecuencia } from "@/features/planeador/lib/filtros-secuencia"
import {
  PlaneadorAlcanceFields,
  type PlaneadorAlcanceSeleccion,
} from "@/features/planeador/components/planeador-docente-selector"

/** Valor de la opción "Todos": el filtro vacío. */
const ALL_VALUE = ""

interface FilterPlaneadorFormProps {
  id: string
  defaultValues: PlaneadorFiltersFormInput
  onSubmit: (
    values: PlaneadorFiltersFormValues,
    alcance?: PlaneadorAlcanceSeleccion,
    secuencia?: FiltrosSecuencia,
  ) => void
  /** Solo el listado de secuencias: Sede, Jornada, Grado y Área. */
  secuencia?: { inicial: FiltrosSecuencia; opciones: OpcionesFiltroSecuencia }
  /** Sede/año/jornada/docente vigentes. Sin esto (docente puro) el form no
   *  muestra esos campos y no los toca al aplicar. */
  alcanceInicial?: PlaneadorAlcanceSeleccion
  /** Campos propios de la pestaña de Actividades. */
  camposDeActividad?: (props: CamposFiltroActividadProps) => React.ReactNode
  /** Catálogo `INSTRUMENTO_EVALUACION` (`useInstrumentoFiltroOptions`):
   *  value = `pk_lista_valor`, que es lo que filtra el backend. */
  instrumentoOptions?: { value: string; label: string }[]
}

/**
 * Campos del panel de "Filtros avanzados" del Planeador. Mismo molde que los
 * `form-filter-*` de los otros listados: un `<form>` con `id`, que el botón
 * "Aplicar filtros" del popover dispara por `form=…`.
 *
 * `buscar` no está acá: la búsqueda libre se escribe en el input de la barra
 * y el buscador la reinyecta al aplicar, para que abrir el panel no borre lo
 * que ya estaba escrito.
 */
export function FilterPlaneadorForm({
  id,
  defaultValues,
  onSubmit,
  instrumentoOptions = [],
  alcanceInicial,
  secuencia,
  camposDeActividad,
}: FilterPlaneadorFormProps) {
  const [filtrosSecuencia, setFiltrosSecuencia] = useState<FiltrosSecuencia>(secuencia?.inicial ?? {})
  // Borrador de la cascada Sede → Año → Jornada → Docente: fuera del form de
  // TanStack porque son números con dependencias entre sí, no strings libres.
  const [alcance, setAlcance] = useState<PlaneadorAlcanceSeleccion>(alcanceInicial ?? {})
  const form = useForm({
    defaultValues,
    validators: { onSubmit: planeadorFiltersFormSchema },
    onSubmit: ({ value }) =>
      onSubmit(value, alcanceInicial ? alcance : undefined, secuencia ? filtrosSecuencia : undefined),
  })

  const estadoItems: Record<string, string> = Object.fromEntries(ESTADO_OPTIONS.map((o) => [o.value, o.label]))
  const instrumentoItems: Record<string, string> = Object.fromEntries(instrumentoOptions.map((o) => [o.value, o.label]))

  return (
    <form
      id={id}
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
      className="flex flex-1 flex-col gap-5 px-4"
    >
      {alcanceInicial && <PlaneadorAlcanceFields value={alcance} onChange={setAlcance} />}
      {secuencia && (
        <FiltroSecuenciasFields value={filtrosSecuencia} onChange={setFiltrosSecuencia} opciones={secuencia.opciones} />
      )}

      {camposDeActividad && (
        <form.Subscribe selector={(state) => state.values}>
          {(valores) => camposDeActividad({ valores, onChange: (campo, valor) => form.setFieldValue(campo, valor) })}
        </form.Subscribe>
      )}

      <div className="grid grid-cols-2 gap-3">
        <form.Field name="estado">
          {(field) => (
            <Field orientation="vertical" variant="outlined" className="gap-2">
              <FieldLabel htmlFor={field.name}>Estado</FieldLabel>
              <ComboboxField
                items={estadoItems}
                value={field.state.value}
                onValueChange={(value) => field.handleChange(value ?? "")}
              >
                <ComboboxFieldTrigger id={field.name} size="sm" className="w-full">
                  <ComboboxFieldValue placeholder="Todos" />
                </ComboboxFieldTrigger>
                <ComboboxFieldContent>
                  <ComboboxGroup>
                    <ComboboxFieldItem value={ALL_VALUE}>Todos</ComboboxFieldItem>
                    {ESTADO_OPTIONS.map((option) => (
                      <ComboboxFieldItem key={option.value} value={option.value}>
                        {option.label}
                      </ComboboxFieldItem>
                    ))}
                  </ComboboxGroup>
                </ComboboxFieldContent>
              </ComboboxField>
            </Field>
          )}
        </form.Field>

        <form.Field name="filtro">
          {(field) => (
            <Field orientation="vertical" variant="outlined" className="gap-2">
              <FieldLabel htmlFor={field.name}>Instrumento</FieldLabel>
              <ComboboxField
                items={instrumentoItems}
                value={field.state.value}
                onValueChange={(value) => field.handleChange(value ?? "")}
              >
                <ComboboxFieldTrigger id={field.name} size="sm" className="w-full">
                  <ComboboxFieldValue placeholder="Todos" />
                </ComboboxFieldTrigger>
                <ComboboxFieldContent>
                  <ComboboxGroup>
                    <ComboboxFieldItem value={ALL_VALUE}>Todos</ComboboxFieldItem>
                    {instrumentoOptions.map((option) => (
                      <ComboboxFieldItem key={option.value} value={option.value}>
                        {option.label}
                      </ComboboxFieldItem>
                    ))}
                  </ComboboxGroup>
                </ComboboxFieldContent>
              </ComboboxField>
            </Field>
          )}
        </form.Field>
      </div>
    </form>
  )
}
