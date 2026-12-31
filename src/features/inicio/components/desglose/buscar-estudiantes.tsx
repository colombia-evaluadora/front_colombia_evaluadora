import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionTerm } from "@/components/search/query-syntax"

import { ComboOpciones as Combo } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { useSearchFiltros } from "@/features/gestion-estudiantil/commons/hooks/use-search-filtros"
import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import { FILTROS_ESTUDIANTES_VACIOS, type FiltrosEstudiantes } from "@/features/inicio/lib/filtros-estudiantes"

interface Props {
  texto: string
  filtros: FiltrosEstudiantes
  sedes: Opcion[]
  grados: Opcion[]
  onBuscar: (texto: string) => void
  onFiltros: (filtros: FiltrosEstudiantes) => void
}

// Sede y Grado no dependen uno del otro: el borrador no pide opciones nuevas.
const sinCascada = () => {}

/**
 * Buscador de la lista de estudiantes del desglose (H.1.IND.3): nombre o documento y, en el embudo, Sede y Grado de
 * la celda; los filtros aplicados quedan escritos en el buscador (`sede:(Sede 2) grado:(6°)`).
 */
export function BuscarEstudiantes({ texto, filtros, sedes, grados, onBuscar, onFiltros }: Props) {
  const s = useSearchFiltros<FiltrosEstudiantes>({
    search: texto,
    onSearchChange: onBuscar,
    filters: filtros,
    applyFilters: onFiltros,
    onClearAll: () => {
      onBuscar("")
      onFiltros(FILTROS_ESTUDIANTES_VACIOS)
    },
    onDraftChange: sinCascada,
    vacios: FILTROS_ESTUDIANTES_VACIOS,
    terms: [optionTerm("sede", "sede", sedes), optionTerm("grado", "grado", grados)],
  })
  const { draft, setDraft } = s

  return (
    <SearchQueryBar
      id="estudiantes-desglose-buscar"
      label="Buscar por nombre o documento"
      placeholder="Buscar"
      value={s.queryText}
      onValueChange={s.setQueryText}
      onClearAll={s.handleClearAll}
      onClearFilters={s.handleClearFilters}
      activeFilterCount={s.activeFilterCount}
      badgeCount={s.badgeCount}
      open={s.open}
      onOpenChange={s.setOpen}
      onApply={s.handleApply}
    >
      <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2">
        <Combo id="estudiantes-desglose-sede" label="Sede" todos="Todas" value={draft.sede} options={sedes} onChange={(sede) => setDraft({ ...draft, sede })} />
        <Combo id="estudiantes-desglose-grado" label="Grado" value={draft.grado} options={grados} onChange={(grado) => setDraft({ ...draft, grado })} />
      </div>
    </SearchQueryBar>
  )
}
