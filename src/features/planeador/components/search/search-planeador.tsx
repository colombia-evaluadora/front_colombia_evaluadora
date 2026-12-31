import { useState } from "react"

import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"

import type {
  PlaneadorFiltersFormInput,
  PlaneadorFiltersFormValues,
} from "@/features/planeador/api/schema"
import { ESTADO_OPTIONS } from "@/features/planeador/api/ui-mappings"
import { FilterPlaneadorForm } from "@/features/planeador/components/forms/form-filter-planeador"
import type { OpcionesFiltroSecuencia } from "@/features/planeador/components/forms/filtro-secuencias-fields"
import type { FiltrosSecuencia } from "@/features/planeador/lib/filtros-secuencia"
import {
  type PlaneadorAlcanceSeleccion,
} from "@/features/planeador/components/planeador-docente-selector"
import {
  alcanceSearchDe,
  usePlaneadorDocenteScope,
} from "@/features/planeador/hooks/use-planeador-docente-scope"

import { CamposFiltroActividad } from "@/features/planeador/components/search/campos-filtro-actividad"

const FILTER_PLANEADOR_FORM_ID = "filter-planeador-form"

// El `htmlFor` de la etiqueta necesita un id estable en el control.
const SEARCH_INPUT_ID = "planeador-search"

interface SearchPlaneadorProps {
  activeFilterCount: number
  filters: PlaneadorFiltersFormInput
  applyFilters: (
    values: PlaneadorFiltersFormValues,
    alcance?: PlaneadorAlcanceSeleccion,
    secuencia?: FiltrosSecuencia,
  ) => void
  /** Solo el listado de secuencias: Sede, Jornada, Grado y Área. */
  secuencia?: { inicial: FiltrosSecuencia; opciones: OpcionesFiltroSecuencia }
  clearAllFilters: () => void
  /** Opciones del filtro "Instrumento" (`useInstrumentoFiltroOptions`):
   *  value = `pk_lista_valor`, label = nombre visible. */
  instrumentoOptions?: { value: string; label: string }[]
  /** Rótulo de la unidad ("Unidad temática"/"Proyecto pedagógico"/…) para la
   *  etiqueta del buscador. Sin él (pestaña de Actividades) queda el genérico. */
  rotuloUnidad?: string
  rotuloArea?: string
  /** Pestaña de Actividades: suma Grado/Grupo, [Área], secuencia y Período de Evaluación. */
  conFiltrosDeActividad?: boolean
}

/**
 * Buscador del Planeador: un solo input con la consulta y el embudo de
 * filtros avanzados detrás, igual que sedes, empleados o periodos. Reemplaza
 * a los tres selects sueltos que tenía la barra antes — lo que ahí eran
 * campos fijos ahora son términos escribibles (`estado:(Pendiente)`) o
 * controles del panel.
 */
export function SearchPlaneador({
  activeFilterCount,
  filters,
  applyFilters,
  clearAllFilters,
  instrumentoOptions = [],
  rotuloUnidad,
  rotuloArea,
  secuencia,
  conFiltrosDeActividad,
}: SearchPlaneadorProps) {
  const [open, setOpen] = useState(false)
  // Sede/Año/Jornada/Docente solo para quien puede mirar el planeador de
  // otros (Super Admin, Rector, Coordinador).
  const scope = usePlaneadorDocenteScope()
  const conAlcance = scope.enVistaConSelector && scope.puedeElegirDocente

  // Ver `@/components/search/query-syntax`: el texto sin clave va a `buscar`
  // y cada filtro avanzado tiene la suya.
  const syntax: QuerySyntax<PlaneadorFiltersFormInput> = {
      empty: { buscar: "", filtro: "", estado: "", grupo: "", area: "", secuencia: "", periodoEval: "" },
      freeText: { key: "actividad", field: "buscar" },
      terms: [
        optionTerm("estado", "estado", [...ESTADO_OPTIONS]),
        optionTerm("instrumento", "filtro", instrumentoOptions),
      ],
    }

  const { search, setSearch, freeText } = useQuerySearch({
    syntax,
    filters,
    applyFilters,
  })

  // El badge del embudo cuenta solo los filtros del panel, no la búsqueda
  // libre —esa ya se ve escrita en el input—.
  const advancedFilterCount = activeFilterCount - (filters.buscar ? 1 : 0)

  function handleApplyAdvanced(
    values: PlaneadorFiltersFormValues,
    alcance?: PlaneadorAlcanceSeleccion,
    filtrosSecuencia?: FiltrosSecuencia,
  ) {
    // El popover no toca la búsqueda libre; el resto de la consulta se
    // reescribe y el buscador la vuelca al input.
    applyFilters({ ...values, buscar: freeText }, alcance, filtrosSecuencia)
    setOpen(false)
  }

  function handleClearAll() {
    clearAllFilters()
    setSearch("")
    setOpen(false)
  }

  return (
    <div className="flex min-w-72 flex-1 flex-col gap-2 md:min-w-[28rem]">
      <SearchQueryBar
        id={SEARCH_INPUT_ID}
        label={`Buscar por nombre, ${(rotuloUnidad ?? "unidad").toLowerCase()}, estado o instrumento…`}
        placeholder="Buscar por"
        className="max-w-3xl"
        value={search}
        onValueChange={setSearch}
        onClearAll={handleClearAll}
        activeFilterCount={activeFilterCount}
        badgeCount={advancedFilterCount}
        open={open}
        onOpenChange={setOpen}
        formId={FILTER_PLANEADOR_FORM_ID}
      >
        <FilterPlaneadorForm
          id={FILTER_PLANEADOR_FORM_ID}
          defaultValues={filters}
          onSubmit={handleApplyAdvanced}
          instrumentoOptions={instrumentoOptions}
          camposDeActividad={conFiltrosDeActividad ? (campo) => <CamposFiltroActividad {...campo} rotuloUnidad={rotuloUnidad} rotuloArea={rotuloArea} /> : undefined}
          alcanceInicial={conAlcance ? alcanceSearchDe(scope) : undefined}
          secuencia={
            secuencia && { ...secuencia, opciones: { ...secuencia.opciones, conSedeJornada: !conAlcance } }
          }
        />
      </SearchQueryBar>
    </div>
  )
}
