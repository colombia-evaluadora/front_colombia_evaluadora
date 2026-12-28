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
  usePlaneadorFiltroPeriodosQuery,
  usePlaneadorFiltroSedesQuery,
} from "@/features/planeador/api/query/use-planeador-filtros-query"
import type { FiltrosSecuencia } from "@/features/planeador/lib/filtros-secuencia"

export interface OpcionesFiltroSecuencia {
  grados: { value: number; label: string }[]
  areas: { value: number; label: string }[]
  rotuloArea: string
  /** Sede y Jornada propias; quien mira otros docentes ya las tiene en el alcance. */
  conSedeJornada: boolean
}

const TODOS = ""

function Selector({
  id,
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  id: string
  label: string
  value: number | undefined
  options: { value: number; label: string }[]
  disabled?: boolean
  onChange: (value: number | undefined) => void
}) {
  const items: Record<string, string> = {
    [TODOS]: "Todos",
    ...Object.fromEntries(options.map((o) => [String(o.value), o.label])),
  }
  return (
    <Field orientation="vertical" variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ComboboxField
        items={items}
        value={value == null ? TODOS : String(value)}
        onValueChange={(v) => onChange(v ? Number(v) : undefined)}
        disabled={disabled}
      >
        <ComboboxFieldTrigger id={id} size="sm" className="w-full">
          <ComboboxFieldValue placeholder="Todos" />
        </ComboboxFieldTrigger>
        <ComboboxFieldContent>
          <ComboboxGroup>
            {Object.entries(items).map(([v, l]) => (
              <ComboboxFieldItem key={v} value={v}>
                {l}
              </ComboboxFieldItem>
            ))}
          </ComboboxGroup>
        </ComboboxFieldContent>
      </ComboboxField>
    </Field>
  )
}

/** Sede, Jornada, Grado y Área del listado de secuencias (§4, búsqueda y filtros). */
export function FiltroSecuenciasFields({
  value,
  onChange,
  opciones,
}: {
  value: FiltrosSecuencia
  onChange: (next: FiltrosSecuencia) => void
  opciones: OpcionesFiltroSecuencia
}) {
  const sedes = usePlaneadorFiltroSedesQuery(opciones.conSedeJornada)
  const periodos = usePlaneadorFiltroPeriodosQuery(value.sedeDocente, opciones.conSedeJornada)
  const jornadas = new Map(
    (periodos.data ?? []).filter((p) => p.jornadaId != null).map((p) => [p.jornadaId as number, p.jornadaNombre]),
  )

  return (
    <div className="grid grid-cols-2 gap-3">
      {opciones.conSedeJornada && (
        <>
          <Selector
            id="filtro-sede"
            label="Sede"
            value={value.sedeDocente}
            options={(sedes.data ?? []).map((s) => ({ value: s.id, label: s.nombre }))}
            onChange={(sedeDocente) => onChange({ ...value, sedeDocente, jornadaDocente: undefined })}
          />
          <Selector
            id="filtro-jornada"
            label="Jornada"
            value={value.jornadaDocente}
            disabled={value.sedeDocente == null}
            options={[...jornadas].map(([v, label]) => ({ value: v, label }))}
            onChange={(jornadaDocente) => onChange({ ...value, jornadaDocente })}
          />
        </>
      )}
      <Selector
        id="filtro-grado"
        label="Grado"
        value={value.grado}
        options={opciones.grados}
        onChange={(grado) => onChange({ ...value, grado })}
      />
      <Selector
        id="filtro-area"
        label={opciones.rotuloArea}
        value={value.asignatura}
        options={opciones.areas}
        onChange={(asignatura) => onChange({ ...value, asignatura })}
      />
    </div>
  )
}
