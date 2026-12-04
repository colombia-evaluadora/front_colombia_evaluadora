import { useEffect, useState } from "react"

import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"

import {
  BLOQUE_LABELS,
  ESTADO_LABELS,
  ORIGEN_LABELS,
  QUE_MIDE_LABELS,
  type RolOpcion,
} from "@/features/administration/tarjetas-inicio/api/types"

/** Filtros del listado (Sección 4.5): la barra busca por Título; el panel trae Origen, Estado, Bloque, Qué mide y Rol. */
export interface TarjetasFilters {
  q: string
  origen: string
  estado: string
  bloque: string
  queMide: string
  rol: string
}

export const EMPTY_TARJETAS_FILTERS: TarjetasFilters = { q: "", origen: "", estado: "", bloque: "", queMide: "", rol: "" }

const opciones = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))
const ORIGEN = opciones(ORIGEN_LABELS)
const ESTADO = opciones(ESTADO_LABELS)
const BLOQUE = opciones(BLOQUE_LABELS)
const QUE_MIDE = opciones(QUE_MIDE_LABELS)

export function contarFiltros(f: TarjetasFilters) {
  return Object.values(f).filter(Boolean).length
}

export function SearchTarjetas({
  filters,
  applyFilters,
  roles,
}: {
  filters: TarjetasFilters
  applyFilters: (f: TarjetasFilters) => void
  roles: RolOpcion[]
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(filters)
  const ROL = roles.map((r) => ({ value: String(r.pkRol), label: r.nombre }))

  const syntax: QuerySyntax<TarjetasFilters> = {
    empty: EMPTY_TARJETAS_FILTERS,
    freeText: { key: "titulo", field: "q" },
    terms: [
      optionTerm("origen", "origen", ORIGEN),
      optionTerm("estado", "estado", ESTADO),
      optionTerm("bloque", "bloque", BLOQUE),
      optionTerm("mide", "queMide", QUE_MIDE),
      optionTerm("rol", "rol", ROL),
    ],
  }
  const { search, setSearch, freeText } = useQuerySearch({ syntax, filters, applyFilters })

  // Al abrir, el panel arranca con los filtros vigentes.
  useEffect(() => {
    if (open) setDraft(filters)
  }, [open, filters])

  const activos = contarFiltros(filters)
  const set = (k: keyof TarjetasFilters) => (v: string) => setDraft((d) => ({ ...d, [k]: v }))

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <SearchQueryBar
        id="tarjetas-search"
        placeholder="Buscar por título"
        value={search}
        onValueChange={setSearch}
        onClearAll={() => {
          applyFilters(EMPTY_TARJETAS_FILTERS)
          setSearch("")
          setOpen(false)
        }}
        onClearFilters={() => setDraft({ ...EMPTY_TARJETAS_FILTERS, q: draft.q })}
        activeFilterCount={activos}
        badgeCount={activos - (filters.q ? 1 : 0)}
        open={open}
        onOpenChange={setOpen}
        onApply={() => {
          applyFilters({ ...draft, q: freeText })
          setOpen(false)
        }}
        size="sm"
      >
        <div className="flex flex-col gap-3 px-4">
          <Filtro id="tarjetas-origen" label="Origen" options={ORIGEN} value={draft.origen} onChange={set("origen")} />
          <Filtro id="tarjetas-estado" label="Estado" options={ESTADO} value={draft.estado} onChange={set("estado")} />
          <Filtro id="tarjetas-bloque" label="Bloque" options={BLOQUE} value={draft.bloque} onChange={set("bloque")} />
          <Filtro id="tarjetas-mide" label="Qué mide" options={QUE_MIDE} value={draft.queMide} onChange={set("queMide")} />
          <Filtro id="tarjetas-rol" label="Rol" options={ROL} value={draft.rol} onChange={set("rol")} />
        </div>
      </SearchQueryBar>
    </div>
  )
}

function Filtro({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  const items = [{ value: "", label: "Todos" }, ...options]
  return (
    <Field orientation="vertical" variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ComboboxField
        items={Object.fromEntries(items.map((i) => [i.value, i.label]))}
        value={value}
        onValueChange={(next) => onChange(next ?? "")}
      >
        <ComboboxFieldTrigger id={id} size="sm" className="w-full">
          <ComboboxFieldValue placeholder="Todos" />
        </ComboboxFieldTrigger>
        <ComboboxFieldContent>
          {items.map((i) => (
            <ComboboxFieldItem key={i.value} value={i.value}>
              {i.label}
            </ComboboxFieldItem>
          ))}
        </ComboboxFieldContent>
      </ComboboxField>
    </Field>
  )
}
