import { useState } from "react"

import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionTerm, textTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"

import type {
  AcademicPeriodsFiltersFormInput,
  AcademicPeriodsFiltersFormValues,
} from "@/features/establishment/academic-period/api/schema"
import {
  useAcademicPeriodStatusesQuery,
  useJornadasQuery,
} from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { useSedeOptionsQuery } from "@/features/establishment/academic-period/api/query/use-sede-options"
import { ENROLLMENT_MODALITIES } from "@/features/establishment/academic-period/api/schema"
import { FilterAcademicPeriodsForm } from "@/features/establishment/academic-period/components/forms/form-filter-academic-periods"

const FILTER_ACADEMIC_PERIODS_FORM_ID = "filter-academic-periods-form"

// El `htmlFor` de la etiqueta necesita un id estable en el control.
const SEARCH_INPUT_ID = "academic-periods-search"

interface SearchAcademicPeriodsProps {
  activeFilterCount: number
  filters: AcademicPeriodsFiltersFormInput
  applyFilters: (values: AcademicPeriodsFiltersFormValues) => void
  clearAllFilters: () => void
}

export function SearchAcademicPeriods({
  activeFilterCount,
  filters,
  applyFilters,
  clearAllFilters,
}: SearchAcademicPeriodsProps) {
  const [open, setOpen] = useState(false)

  const { data: statusOptions = [] } = useAcademicPeriodStatusesQuery()
  const { data: jornadas = [] } = useJornadasQuery()
  const { data: sedes = [] } = useSedeOptionsQuery()

  // Los filtros se escriben dentro del input —`año:(2026) estado:(Abierto)`—
  // igual que en el resto de los listados.
  // Ver `@/components/search/query-syntax`.
  const syntax: QuerySyntax<AcademicPeriodsFiltersFormInput> = {
      empty: { sedeName: "", sedeId: "", jornadaId: "", schoolYearId: "", enrollmentModality: "", statusId: "" },
      freeText: { key: "sede", field: "sedeName" },
      terms: [
        textTerm("año", "schoolYearId"),
        optionTerm(
          "estado",
          "statusId",
          statusOptions.map((option) => ({
            value: String(option.id),
            label: option.label,
          })),
        ),
        optionTerm(
          "jornada",
          "jornadaId",
          jornadas.map((j) => ({ value: String(j.id), label: j.name })),
        ),
        optionTerm(
          "modalidad",
          "enrollmentModality",
          ENROLLMENT_MODALITIES.map((m) => ({ value: m.value, label: m.label })),
        ),
        optionTerm(
          "sedes",
          "sedeId",
          sedes.map((s) => ({ value: String(s.pk_sede), label: s.nombre })),
        ),
      ],
    }

  const { search, setSearch, freeText } = useQuerySearch({ syntax, filters, applyFilters })

  // `filters` viene de la URL. Los filtros avanzados (sede, jornada, año, modalidad, estado) se
  // cuentan aparte del buscador de sede para el badge del botón.
  const advancedFilterCount = activeFilterCount - (filters.sedeName ? 1 : 0)

  function handleApplyAdvanced(values: AcademicPeriodsFiltersFormValues) {
    // El popover no toca la búsqueda libre; el resto de la consulta se
    // reescribe y el buscador la vuelca al input.
    applyFilters({ ...values, sedeName: freeText })
    setOpen(false)
  }

  function handleClearAll() {
    clearAllFilters()
    setSearch("")
    setOpen(false)
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <SearchQueryBar
        id={SEARCH_INPUT_ID}
        placeholder="Buscar por sede o año"
        value={search}
        onValueChange={setSearch}
        onClearAll={handleClearAll}
        activeFilterCount={activeFilterCount}
        badgeCount={advancedFilterCount}
        open={open}
        onOpenChange={setOpen}
        formId={FILTER_ACADEMIC_PERIODS_FORM_ID}
      >
        <FilterAcademicPeriodsForm
          id={FILTER_ACADEMIC_PERIODS_FORM_ID}
          defaultValues={filters}
          onSubmit={handleApplyAdvanced}
        />
      </SearchQueryBar>
    </div>
  )
}
