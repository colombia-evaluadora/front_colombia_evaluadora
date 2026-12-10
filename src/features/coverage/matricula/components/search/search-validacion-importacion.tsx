import { useState } from "react"

import { optionTerm, type QueryOption, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"

import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import type { FiltrosValidacion } from "@/features/coverage/matricula/lib/filtrar-validacion"

const SIN_FILTROS: FiltrosValidacion = { texto: "", resultado: "" }

/** Buscador de la validación previa (C.1.IMP.3 y 11): documento o estudiante y el filtro Resultado en la sintaxis. */
export function SearchValidacionImportacion({
  opciones,
  filtros,
  onFiltros,
}: {
  opciones: QueryOption[]
  filtros: FiltrosValidacion
  onFiltros: (f: FiltrosValidacion) => void
}) {
  const syntax: QuerySyntax<FiltrosValidacion> = {
    empty: SIN_FILTROS,
    terms: [optionTerm("resultado", "resultado", opciones)],
    freeText: { key: "texto", field: "texto" },
  }
  const { search, setSearch } = useQuerySearch({ syntax, filters: filtros, applyFilters: onFiltros })
  const [abierto, setAbierto] = useState(false)
  const [borrador, setBorrador] = useState("")

  return (
    <SearchQueryBar
      id="importacion-validacion-search"
      placeholder="Buscar por documento o estudiante"
      value={search}
      onValueChange={setSearch}
      onClearAll={() => {
        setSearch("")
        onFiltros(SIN_FILTROS)
      }}
      onClearFilters={() => setBorrador("")}
      activeFilterCount={(filtros.resultado ? 1 : 0) + (filtros.texto ? 1 : 0)}
      badgeCount={filtros.resultado ? 1 : 0}
      open={abierto}
      onOpenChange={(o) => {
        if (o) setBorrador(filtros.resultado)
        setAbierto(o)
      }}
      onApply={() => {
        onFiltros({ ...filtros, resultado: borrador })
        setAbierto(false)
      }}
    >
      <div className="px-4">
        <MatriculaSelectField
          id="importacion-validacion-resultado"
          label="Resultado"
          placeholder="Todos"
          value={borrador}
          options={opciones.map((o) => o.value)}
          labelFor={(v) => opciones.find((o) => o.value === v)?.label ?? v}
          onChange={setBorrador}
        />
      </div>
    </SearchQueryBar>
  )
}
