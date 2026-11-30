import { establishmentsRoute } from "@/router"

import type { VinculosFiltersFormInput } from "@/features/establishment/institution/api/schema"

/** Búsqueda por nombre o documento y filtros Tipo y Estado de la pestaña Vínculos, en la URL. */
export function useVinculosFilters() {
  const search = establishmentsRoute.useSearch()
  const navigate = establishmentsRoute.useNavigate()

  const applyFilters = (values: VinculosFiltersFormInput) => {
    navigate({
      search: (prev) => ({
        ...prev,
        vSearch: values.search || undefined,
        vTipos: values.tipos.length ? values.tipos.slice(0, 1) : undefined,
        vEstados: values.estados.length ? values.estados.slice(0, 1) : undefined,
        page: 0,
      }),
      replace: true,
    })
  }

  const clearAllFilters = () => {
    navigate({
      search: (prev) => ({
        ...prev,
        vSearch: undefined,
        vTipos: undefined,
        vEstados: undefined,
        page: 0,
      }),
      replace: true,
    })
  }

  const filters: VinculosFiltersFormInput = {
    search: search.vSearch ?? "",
    tipos: search.vTipos ?? [],
    estados: search.vEstados ?? [],
  }

  return {
    filters,
    applyFilters,
    clearAllFilters,
    activeFilterCount:
      (search.vSearch ? 1 : 0) + (search.vTipos?.length ?? 0) + (search.vEstados?.length ?? 0),
  }
}
