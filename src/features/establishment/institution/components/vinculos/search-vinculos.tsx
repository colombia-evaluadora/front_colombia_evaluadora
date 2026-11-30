import { useEffect, useState } from "react"

import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionsTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"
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
  ESTADOS_VINCULO,
  type EstadoVinculo,
  type VinculosFiltersFormInput,
} from "@/features/establishment/institution/api/schema"
import { useTiposVinculoQuery } from "@/features/establishment/institution/api/query/use-vinculos"
import { ESTADO_VINCULO_UI } from "@/features/establishment/institution/utils/vinculos"

const ESTADO_OPTIONS = ESTADOS_VINCULO.map((value) => ({
  value,
  label: ESTADO_VINCULO_UI[value].label,
}))

interface SearchVinculosProps {
  filters: VinculosFiltersFormInput
  applyFilters: (values: VinculosFiltersFormInput) => void
  clearAllFilters: () => void
  activeFilterCount: number
}

/**
 * Buscador por nombre o documento con los filtros Tipo y Estado (E.1.VIN.1). Los filtros se escriben en el
 * mismo buscador (`tipo:(Exalumno) estado:(Pendiente) texto`), sin fila de chips aparte.
 */
export function SearchVinculos({
  filters,
  applyFilters,
  clearAllFilters,
  activeFilterCount,
}: SearchVinculosProps) {
  const [open, setOpen] = useState(false)
  const [draftTipo, setDraftTipo] = useState(filters.tipos[0] ?? "")
  const [draftEstado, setDraftEstado] = useState<string>(filters.estados[0] ?? "")
  // Tipos de la Lista de Valores: el filtro viaja con el pk; el input muestra el nombre.
  const { data: tipos = [] } = useTiposVinculoQuery()
  const tipoOptions = tipos.map((t) => ({ value: String(t.value), label: t.label }))

  const syntax: QuerySyntax<VinculosFiltersFormInput> = {
    empty: { search: "", tipos: [], estados: [] },
    freeText: { key: "texto", field: "search" },
    terms: [
      optionsTerm("tipo", "tipos", tipoOptions),
      optionsTerm("estado", "estados", ESTADO_OPTIONS),
    ],
  }

  const { search, setSearch, freeText } = useQuerySearch({ syntax, filters, applyFilters })
  const advancedFilterCount = activeFilterCount - (filters.search ? 1 : 0)

  // Reinicia el borrador cada vez que se abre el popover.
  useEffect(() => {
    if (open) {
      setDraftTipo(filters.tipos[0] ?? "")
      setDraftEstado(filters.estados[0] ?? "")
    }
  }, [open, filters.tipos, filters.estados])

  function handleApplyAdvanced() {
    applyFilters({
      search: freeText,
      tipos: draftTipo ? [draftTipo] : [],
      estados: draftEstado ? [draftEstado as EstadoVinculo] : [],
    })
    setOpen(false)
  }

  function handleClearAll() {
    clearAllFilters()
    setSearch("")
    setOpen(false)
  }

  const tipoItems = [{ value: "", label: "Todos" }, ...tipoOptions]
  const estadoItems = [{ value: "", label: "Todos" }, ...ESTADO_OPTIONS]

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <SearchQueryBar
        id="vinculos-participacion-search"
        placeholder="Buscar por nombre o documento"
        value={search}
        onValueChange={setSearch}
        onClearAll={handleClearAll}
        onClearFilters={() => {
          setDraftTipo("")
          setDraftEstado("")
        }}
        activeFilterCount={activeFilterCount}
        badgeCount={advancedFilterCount}
        open={open}
        onOpenChange={setOpen}
        onApply={handleApplyAdvanced}
        size="sm"
      >
        <div className="px-4">
          <div className="grid grid-cols-2 gap-3">
            <Field orientation="vertical" variant="outlined" className="gap-2">
              <FieldLabel htmlFor="vinculos-tipo">Tipo</FieldLabel>
              <ComboboxField
                items={toSelectItemsMap(tipoItems)}
                value={draftTipo}
                onValueChange={(value) => setDraftTipo(value ?? "")}
              >
                <ComboboxFieldTrigger id="vinculos-tipo" size="sm" className="w-full">
                  <ComboboxFieldValue placeholder="Todos" />
                </ComboboxFieldTrigger>
                <ComboboxFieldContent>
                  {tipoItems.map((item) => (
                    <ComboboxFieldItem key={item.value} value={item.value}>
                      {item.label}
                    </ComboboxFieldItem>
                  ))}
                </ComboboxFieldContent>
              </ComboboxField>
            </Field>

            <Field orientation="vertical" variant="outlined" className="gap-2">
              <FieldLabel htmlFor="vinculos-estado">Estado</FieldLabel>
              <ComboboxField
                items={toSelectItemsMap(estadoItems)}
                value={draftEstado}
                onValueChange={(value) => setDraftEstado(value ?? "")}
              >
                <ComboboxFieldTrigger id="vinculos-estado" size="sm" className="w-full">
                  <ComboboxFieldValue placeholder="Todos" />
                </ComboboxFieldTrigger>
                <ComboboxFieldContent>
                  {estadoItems.map((item) => (
                    <ComboboxFieldItem key={item.value} value={item.value}>
                      {item.label}
                    </ComboboxFieldItem>
                  ))}
                </ComboboxFieldContent>
              </ComboboxField>
            </Field>
          </div>
        </div>
      </SearchQueryBar>
    </div>
  )
}
